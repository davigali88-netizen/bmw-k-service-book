using System.Globalization;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using System.Threading.Channels;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Npgsql;
using NpgsqlTypes;
using WebPush;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 50 * 1024 * 1024);

var connectionString = ResolveOrdersConnectionString(builder.Configuration);
var initialAdminEmail = NormalizeEmail(builder.Configuration["InitialAdmin:Email"]);
var initialAdminName = builder.Configuration["InitialAdmin:DisplayName"]?.Trim();
var initialAdminPassword = builder.Configuration["InitialAdmin:Password"];
var publicOrigin = builder.Configuration["PublicOrigin"] ?? builder.Configuration["RENDER_EXTERNAL_URL"];
var webPushOptions = new WebPushOptions(
    builder.Configuration["WebPush:Subject"],
    builder.Configuration["WebPush:PublicKey"],
    builder.Configuration["WebPush:PrivateKey"]);
if (webPushOptions.IsPartiallyConfigured)
{
    throw new InvalidOperationException(
        "Configure WebPush__Subject, WebPush__PublicKey, and WebPush__PrivateKey together, or leave all three unset.");
}
if (string.IsNullOrWhiteSpace(connectionString) ||
    string.IsNullOrWhiteSpace(initialAdminEmail) ||
    string.IsNullOrWhiteSpace(initialAdminName) ||
    initialAdminName.Length > 100 ||
    string.IsNullOrWhiteSpace(initialAdminPassword) ||
    initialAdminPassword.Length < 12 ||
    !Uri.TryCreate(publicOrigin, UriKind.Absolute, out var publicUri) ||
    (publicUri.Scheme != Uri.UriSchemeHttps && builder.Environment.IsProduction()))
{
    throw new InvalidOperationException(
        "Configure ConnectionStrings__Orders, InitialAdmin__Email, InitialAdmin__Password (12+ characters), and PublicOrigin before starting the service.");
}

builder.Services.AddSingleton(NpgsqlDataSource.Create(connectionString));
builder.Services.AddSingleton<PasswordHasher<AppUser>>();
builder.Services.AddSingleton<RealtimeHub>();
builder.Services.AddSingleton(new PublicOrigin(publicUri!));
builder.Services.AddSingleton(webPushOptions);
builder.Services.AddSingleton<WebPushClient>();
builder.Services.AddSingleton<PushNotificationService>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("login", context =>
    {
        var forwarded = context.Request.Headers["X-Forwarded-For"].ToString()
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .LastOrDefault();
        var client = forwarded ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(client, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 12,
            Window = TimeSpan.FromMinutes(5),
            QueueLimit = 0,
            AutoReplenishment = true
        });
    });
});

var app = builder.Build();
var dataSource = app.Services.GetRequiredService<NpgsqlDataSource>();
var passwordHasher = app.Services.GetRequiredService<PasswordHasher<AppUser>>();

await InitializeDatabaseAsync(dataSource, initialAdminEmail, initialAdminName, initialAdminPassword, passwordHasher);

app.UseExceptionHandler(errorApp => errorApp.Run(async context =>
{
    var exception = context.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>()?.Error;
    app.Logger.LogError(exception, "An unhandled request error occurred.");
    context.Response.StatusCode = StatusCodes.Status500InternalServerError;
    context.Response.ContentType = "application/json";
    await context.Response.WriteAsJsonAsync(new { error = "server_error" });
}));

app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    context.Response.Headers["Content-Security-Policy"] =
        "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
    if (context.Request.Path.StartsWithSegments("/api"))
    {
        context.Response.Headers.CacheControl = "no-store";
    }

    await next();
});

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRateLimiter();

app.MapGet("/api/health", async (NpgsqlDataSource database, CancellationToken cancellationToken) =>
{
    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand("SELECT 1", connection);
    await command.ExecuteScalarAsync(cancellationToken);
    return Results.Ok(new { status = "ok" });
});

app.MapPost("/api/login", async (
    LoginRequest request,
    HttpContext context,
    NpgsqlDataSource database,
    PasswordHasher<AppUser> hasher,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var email = NormalizeEmail(request.Email);
    if (email is null || string.IsNullOrEmpty(request.Password))
    {
        return Results.Json(new { error = "invalid_credentials" }, statusCode: StatusCodes.Status401Unauthorized);
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand(
        "SELECT id, email, display_name, password_hash, role FROM users WHERE email = @email AND active = TRUE",
        connection);
    command.Parameters.AddWithValue("email", email);
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    if (!await reader.ReadAsync(cancellationToken))
    {
        return Results.Json(new { error = "invalid_credentials" }, statusCode: StatusCodes.Status401Unauthorized);
    }

    var user = new AppUser(
        reader.GetGuid(0),
        reader.GetString(1),
        reader.GetString(2),
        reader.GetString(4),
        true,
        reader.GetString(3));
    if (hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
    {
        return Results.Json(new { error = "invalid_credentials" }, statusCode: StatusCodes.Status401Unauthorized);
    }

    await reader.CloseAsync();
    var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
        .TrimEnd('=').Replace('+', '-').Replace('/', '_');
    var expiresAt = DateTime.UtcNow.AddDays(14);
    await using var sessionCommand = new NpgsqlCommand(
        "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (@token_hash, @user_id, @expires_at)",
        connection);
    sessionCommand.Parameters.AddWithValue("token_hash", NpgsqlDbType.Bytea, HashToken(token));
    sessionCommand.Parameters.AddWithValue("user_id", NpgsqlDbType.Uuid, user.Id);
    sessionCommand.Parameters.AddWithValue("expires_at", NpgsqlDbType.TimestampTz, expiresAt);
    await sessionCommand.ExecuteNonQueryAsync(cancellationToken);

    context.Response.Cookies.Append("adent_session", token, SessionCookieOptions(context));
    return Results.Ok(ToProfile(user));
}).RequireRateLimiting("login");

app.MapPost("/api/logout", async (
    HttpContext context,
    NpgsqlDataSource database,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    if (context.Request.Cookies.TryGetValue("adent_session", out var token))
    {
        await using var connection = await database.OpenConnectionAsync(cancellationToken);
        await using var command = new NpgsqlCommand("DELETE FROM sessions WHERE token_hash = @token_hash", connection);
        command.Parameters.AddWithValue("token_hash", NpgsqlDbType.Bytea, HashToken(token));
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    context.Response.Cookies.Delete("adent_session", SessionCookieOptions(context));
    return Results.NoContent();
});

app.MapPost("/api/password", async (
    ChangePasswordRequest request,
    HttpContext context,
    NpgsqlDataSource database,
    PasswordHasher<AppUser> hasher,
    RealtimeHub hub,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null || !context.Request.Cookies.TryGetValue("adent_session", out var token))
    {
        return Results.Unauthorized();
    }
    if (string.IsNullOrEmpty(request.CurrentPassword) ||
        request.CurrentPassword.Length > 128 ||
        string.IsNullOrEmpty(request.NewPassword) ||
        request.NewPassword.Length is < 12 or > 128)
    {
        return Results.BadRequest(new { error = "invalid_new_password" });
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
    await using var select = new NpgsqlCommand(
        "SELECT password_hash FROM users WHERE id = @user_id AND active = TRUE FOR UPDATE",
        connection,
        transaction);
    select.Parameters.AddWithValue("user_id", NpgsqlDbType.Uuid, user.Id);
    var currentHash = (string?)await select.ExecuteScalarAsync(cancellationToken);
    if (currentHash is null)
    {
        return Results.Unauthorized();
    }
    if (hasher.VerifyHashedPassword(user, currentHash, request.CurrentPassword) == PasswordVerificationResult.Failed)
    {
        return Results.BadRequest(new { error = "incorrect_password" });
    }

    var newHash = hasher.HashPassword(user, request.NewPassword);
    await using (var update = new NpgsqlCommand(
        "UPDATE users SET password_hash = @password_hash WHERE id = @user_id",
        connection,
        transaction))
    {
        update.Parameters.AddWithValue("password_hash", newHash);
        update.Parameters.AddWithValue("user_id", NpgsqlDbType.Uuid, user.Id);
        await update.ExecuteNonQueryAsync(cancellationToken);
    }
    await using (var revoke = new NpgsqlCommand(
        "DELETE FROM sessions WHERE user_id = @user_id AND token_hash <> @current_token_hash",
        connection,
        transaction))
    {
        revoke.Parameters.AddWithValue("user_id", NpgsqlDbType.Uuid, user.Id);
        revoke.Parameters.AddWithValue("current_token_hash", NpgsqlDbType.Bytea, HashToken(token));
        await revoke.ExecuteNonQueryAsync(cancellationToken);
    }

    await transaction.CommitAsync(cancellationToken);
    hub.CloseOtherSessions(user.Id, HashToken(token));
    return Results.NoContent();
});

app.MapGet("/api/me", async (HttpContext context, NpgsqlDataSource database, CancellationToken cancellationToken) =>
{
    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    return user is null ? Results.Unauthorized() : Results.Ok(ToProfile(user));
});

app.MapGet("/api/push/config", async (
    HttpContext context,
    NpgsqlDataSource database,
    WebPushOptions options,
    CancellationToken cancellationToken) =>
{
    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null)
    {
        return Results.Unauthorized();
    }
    if (user.Role is not ("admin" or "manager"))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    return Results.Ok(new PushConfiguration(options.IsConfigured, options.PublicKey));
});

app.MapPost("/api/push/subscriptions", async (
    PushSubscriptionRequest request,
    HttpContext context,
    NpgsqlDataSource database,
    WebPushOptions options,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null)
    {
        return Results.Unauthorized();
    }
    if (user.Role is not ("admin" or "manager"))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }
    if (!options.IsConfigured)
    {
        return Results.Conflict(new { error = "push_not_configured" });
    }
    if (!PushSubscriptionRules.IsAllowedEndpoint(request.Endpoint) ||
        !PushSubscriptionRules.IsBase64Url(request.P256dh, 80, 100) ||
        !PushSubscriptionRules.IsBase64Url(request.Auth, 16, 32) ||
        !PushSubscriptionRules.IsSupportedLanguage(request.Language))
    {
        return Results.BadRequest(new { error = "invalid_push_subscription" });
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand(
        """
        INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth, language)
        VALUES (@endpoint, @user_id, @p256dh, @auth, @language)
        ON CONFLICT (endpoint) DO UPDATE
        SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh,
            auth = EXCLUDED.auth, language = EXCLUDED.language,
            updated_at = clock_timestamp()
        """,
        connection);
    command.Parameters.AddWithValue("endpoint", request.Endpoint!);
    command.Parameters.AddWithValue("user_id", NpgsqlDbType.Uuid, user.Id);
    command.Parameters.AddWithValue("p256dh", request.P256dh!);
    command.Parameters.AddWithValue("auth", request.Auth!);
    command.Parameters.AddWithValue("language", request.Language ?? "fr");
    await command.ExecuteNonQueryAsync(cancellationToken);
    return Results.NoContent();
});

app.MapDelete("/api/push/subscriptions", async (
    [FromBody] PushSubscriptionDeleteRequest request,
    HttpContext context,
    NpgsqlDataSource database,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null)
    {
        return Results.Unauthorized();
    }
    if (user.Role is not ("admin" or "manager"))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }
    if (!PushSubscriptionRules.IsAllowedEndpoint(request.Endpoint))
    {
        return Results.BadRequest(new { error = "invalid_push_subscription" });
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand(
        "DELETE FROM push_subscriptions WHERE endpoint = @endpoint AND user_id = @user_id",
        connection);
    command.Parameters.AddWithValue("endpoint", request.Endpoint!);
    command.Parameters.AddWithValue("user_id", NpgsqlDbType.Uuid, user.Id);
    await command.ExecuteNonQueryAsync(cancellationToken);
    return Results.NoContent();
});

app.MapGet("/api/orders", async (HttpContext context, NpgsqlDataSource database, CancellationToken cancellationToken) =>
{
    if (await GetCurrentUserAsync(context, database, cancellationToken) is null)
    {
        return Results.Unauthorized();
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand(
        "SELECT payload::text, photo, updated_at FROM orders ORDER BY created_at DESC, id",
        connection);
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    var orders = new List<OrderDto>();
    while (await reader.ReadAsync(cancellationToken))
    {
        orders.Add(ReadOrder(reader));
    }

    return Results.Ok(orders);
});

app.MapPost("/api/orders", async (
    OrderDto order,
    HttpContext context,
    NpgsqlDataSource database,
    RealtimeHub hub,
    PushNotificationService pushNotifications,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null)
    {
        return Results.Unauthorized();
    }

    if (!OrderValidation.TryValidate(order, out var photo, out var validationError))
    {
        return Results.BadRequest(new { error = validationError });
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    try
    {
        var saved = await InsertOrderAsync(connection, null, order, photo, user.Id, cancellationToken);
        hub.Publish(new OrderChanged("created", order.Id, user.Id));
        await pushNotifications.NotifyResponsibleUsersAsync(order.Type, order.Urgent, cancellationToken);
        return Results.Created($"/api/orders/{order.Id}", saved);
    }
    catch (PostgresException exception) when (exception.SqlState == PostgresErrorCodes.UniqueViolation)
    {
        return Results.Conflict(new { error = "order_already_exists" });
    }
});

app.MapPut("/api/orders/{id:guid}", async (
    Guid id,
    OrderDto order,
    HttpContext context,
    NpgsqlDataSource database,
    RealtimeHub hub,
    PushNotificationService pushNotifications,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null)
    {
        return Results.Unauthorized();
    }

    if (id.ToString() != order.Id)
    {
        return Results.BadRequest(new { error = "invalid_order" });
    }
    if (!OrderValidation.TryValidate(order, out var photo, out var validationError))
    {
        return Results.BadRequest(new { error = validationError });
    }

    if (!DateTimeOffset.TryParse(order.UpdatedAt, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var expectedUpdatedAt))
    {
        return Results.BadRequest(new { error = "missing_order_revision" });
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
    await using var select = new NpgsqlCommand(
        "SELECT completed, completed_at, COALESCE((payload->>'urgent')::boolean, FALSE), updated_at FROM orders WHERE id = @id FOR UPDATE",
        connection,
        transaction);
    select.Parameters.AddWithValue("id", NpgsqlDbType.Uuid, id);
    await using var reader = await select.ExecuteReaderAsync(cancellationToken);
    if (!await reader.ReadAsync(cancellationToken))
    {
        return Results.NotFound();
    }

    var wasCompleted = reader.GetBoolean(0);
    var previousCompletedAt = reader.IsDBNull(1) ? "" : reader.GetDateTime(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
    var wasUrgent = reader.GetBoolean(2);
    var actualUpdatedAt = reader.GetDateTime(3);
    await reader.CloseAsync();
    if (DateTime.SpecifyKind(actualUpdatedAt, DateTimeKind.Utc) != expectedUpdatedAt.UtcDateTime)
    {
        return Results.Conflict(new { error = "order_changed_by_another_user" });
    }
    if (user.Role != "admin" && user.Role != "manager" &&
        (order.Completed != wasCompleted || order.CompletedAt != previousCompletedAt))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var saved = await UpdateOrderAsync(connection, transaction, order, photo, user.Id, cancellationToken);
    await transaction.CommitAsync(cancellationToken);
    hub.Publish(new OrderChanged("updated", order.Id, user.Id));
    if (!order.Completed && order.Urgent && !wasUrgent)
    {
        await pushNotifications.NotifyResponsibleUsersAsync(order.Type, true, cancellationToken);
    }
    return Results.Ok(saved);
});

app.MapDelete("/api/orders/{id:guid}", async (
    Guid id,
    HttpContext context,
    NpgsqlDataSource database,
    RealtimeHub hub,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null)
    {
        return Results.Unauthorized();
    }
    if (user.Role != "admin")
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand("DELETE FROM orders WHERE id = @id", connection);
    command.Parameters.AddWithValue("id", NpgsqlDbType.Uuid, id);
    if (await command.ExecuteNonQueryAsync(cancellationToken) == 0)
    {
        return Results.NotFound();
    }

    hub.Publish(new OrderChanged("deleted", id.ToString(), user.Id));
    return Results.NoContent();
});

app.MapGet("/api/users", async (HttpContext context, NpgsqlDataSource database, CancellationToken cancellationToken) =>
{
    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null)
    {
        return Results.Unauthorized();
    }
    if (user.Role != "admin")
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand(
        "SELECT id, email, display_name, role, active FROM users ORDER BY display_name, email",
        connection);
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    var users = new List<UserProfile>();
    while (await reader.ReadAsync(cancellationToken))
    {
        users.Add(new UserProfile(reader.GetGuid(0), reader.GetString(1), reader.GetString(2), reader.GetString(3), reader.GetBoolean(4)));
    }

    return Results.Ok(users);
});

app.MapPost("/api/users", async (
    CreateUserRequest request,
    HttpContext context,
    NpgsqlDataSource database,
    PasswordHasher<AppUser> hasher,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var administrator = await GetCurrentUserAsync(context, database, cancellationToken);
    if (administrator is null)
    {
        return Results.Unauthorized();
    }
    if (administrator.Role != "admin")
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var email = NormalizeEmail(request.Email);
    var displayName = request.DisplayName?.Trim();
    var role = request.Role ?? "staff";
    if (email is null || string.IsNullOrWhiteSpace(displayName) ||
        displayName.Length > 100 || request.Password is null ||
        request.Password.Length < 12 || request.Password.Length > 128 ||
        (role != "staff" && role != "manager"))
    {
        return Results.BadRequest(new { error = "invalid_user" });
    }

    var newUser = new AppUser(Guid.NewGuid(), email, displayName, role, true, "");
    var passwordHash = hasher.HashPassword(newUser, request.Password);
    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand(
        "INSERT INTO users (id, email, display_name, password_hash, role, active) VALUES (@id, @email, @display_name, @password_hash, @role, TRUE)",
        connection);
    command.Parameters.AddWithValue("id", NpgsqlDbType.Uuid, newUser.Id);
    command.Parameters.AddWithValue("email", email);
    command.Parameters.AddWithValue("display_name", displayName);
    command.Parameters.AddWithValue("password_hash", passwordHash);
    command.Parameters.AddWithValue("role", role);
    try
    {
        await command.ExecuteNonQueryAsync(cancellationToken);
    }
    catch (PostgresException exception) when (exception.SqlState == PostgresErrorCodes.UniqueViolation)
    {
        return Results.Conflict(new { error = "email_already_exists" });
    }

    return Results.Created($"/api/users/{newUser.Id}", ToProfile(newUser));
});

app.MapPut("/api/users/{id:guid}/active", async (
    Guid id,
    SetUserActiveRequest request,
    HttpContext context,
    NpgsqlDataSource database,
    RealtimeHub hub,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var administrator = await GetCurrentUserAsync(context, database, cancellationToken);
    if (administrator is null)
    {
        return Results.Unauthorized();
    }
    if (administrator.Role != "admin")
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
    await using (var update = new NpgsqlCommand(
        "UPDATE users SET active = @active WHERE id = @user_id AND role IN ('staff', 'manager')",
        connection,
        transaction))
    {
        update.Parameters.AddWithValue("active", request.Active);
        update.Parameters.AddWithValue("user_id", NpgsqlDbType.Uuid, id);
        if (await update.ExecuteNonQueryAsync(cancellationToken) == 0)
        {
            return Results.NotFound();
        }
    }

    if (!request.Active)
    {
        await using var revoke = new NpgsqlCommand(
            "DELETE FROM sessions WHERE user_id = @user_id",
            connection,
            transaction);
        revoke.Parameters.AddWithValue("user_id", NpgsqlDbType.Uuid, id);
        await revoke.ExecuteNonQueryAsync(cancellationToken);
    }
    await transaction.CommitAsync(cancellationToken);
    if (!request.Active)
    {
        hub.CloseUserSessions(id);
    }

    return Results.NoContent();
});

app.MapPost("/api/orders/restore", async (
    RestoreRequest request,
    HttpContext context,
    NpgsqlDataSource database,
    RealtimeHub hub,
    PublicOrigin origin,
    CancellationToken cancellationToken) =>
{
    if (!HasExpectedOrigin(context, origin))
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }

    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null)
    {
        return Results.Unauthorized();
    }
    if (user.Role != "admin")
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }
    if (request.Version != 1 || request.Orders is null || request.Orders.Count > 500)
    {
        return Results.BadRequest(new { error = "invalid_backup" });
    }

    var validated = new List<(OrderDto Order, byte[]? Photo)>();
    var ids = new HashSet<Guid>();
    foreach (var order in request.Orders)
    {
        if (!OrderValidation.TryValidate(order, out var photo, out _) ||
            !Guid.TryParse(order.Id, out var id) || !ids.Add(id))
        {
            return Results.BadRequest(new { error = "invalid_backup" });
        }
        validated.Add((order with { UpdatedAt = null }, photo));
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
    await using (var delete = new NpgsqlCommand("DELETE FROM orders", connection, transaction))
    {
        await delete.ExecuteNonQueryAsync(cancellationToken);
    }
    foreach (var (order, photo) in validated)
    {
        await InsertOrderAsync(connection, transaction, order, photo, user.Id, cancellationToken);
    }
    await transaction.CommitAsync(cancellationToken);
    hub.Publish(new OrderChanged("restored", "", user.Id));
    return Results.Ok(new { restored = validated.Count });
});

app.MapGet("/api/events", async (
    HttpContext context,
    NpgsqlDataSource database,
    RealtimeHub hub,
    CancellationToken cancellationToken) =>
{
    var user = await GetCurrentUserAsync(context, database, cancellationToken);
    if (user is null || !context.Request.Cookies.TryGetValue("adent_session", out var token))
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return;
    }

    context.Response.ContentType = "text/event-stream";
    context.Response.Headers.CacheControl = "no-cache, no-store";
    context.Response.Headers["X-Accel-Buffering"] = "no";
    var subscription = hub.Subscribe(user.Id, HashToken(token));
    try
    {
        await context.Response.WriteAsync("retry: 3000\n\n", cancellationToken);
        await context.Response.Body.FlushAsync(cancellationToken);
        await foreach (var message in subscription.Reader.ReadAllAsync(cancellationToken))
        {
            await context.Response.WriteAsync($"data: {message}\n\n", cancellationToken);
            await context.Response.Body.FlushAsync(cancellationToken);
        }
    }
    catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
    {
    }
    finally
    {
        hub.Unsubscribe(subscription.Id);
    }
});

app.Run();

static async Task InitializeDatabaseAsync(
    NpgsqlDataSource database,
    string administratorEmail,
    string administratorName,
    string administratorPassword,
    PasswordHasher<AppUser> hasher)
{
    const string schema = """
        CREATE TABLE IF NOT EXISTS users (
            id uuid PRIMARY KEY,
            email text NOT NULL UNIQUE,
            display_name text NOT NULL,
            password_hash text NOT NULL,
            role text NOT NULL CHECK (role IN ('admin', 'staff', 'manager')),
            active boolean NOT NULL DEFAULT TRUE,
            created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash bytea PRIMARY KEY,
            user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at timestamptz NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS sessions_expiration_idx ON sessions (expires_at);
        CREATE TABLE IF NOT EXISTS push_subscriptions (
            endpoint text PRIMARY KEY,
            user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            p256dh text NOT NULL,
            auth text NOT NULL,
            language text NOT NULL DEFAULT 'fr' CHECK (language IN ('fr', 'es', 'en')),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS push_subscriptions_user_idx ON push_subscriptions (user_id);
        CREATE TABLE IF NOT EXISTS orders (
            id uuid PRIMARY KEY,
            order_type text NOT NULL CHECK (order_type IN ('dental', 'material')),
            created_at date NOT NULL,
            completed boolean NOT NULL DEFAULT FALSE,
            completed_at date NULL,
            payload jsonb NOT NULL,
            photo bytea NULL,
            created_by uuid NOT NULL REFERENCES users(id),
            updated_by uuid NOT NULL REFERENCES users(id),
            updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
        );
        CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC);
        DELETE FROM sessions WHERE expires_at <= now();
        """;

    await using var connection = await database.OpenConnectionAsync();
    await using (var command = new NpgsqlCommand(schema, connection))
    {
        await command.ExecuteNonQueryAsync();
    }

    await using (var command = new NpgsqlCommand(
        """
        ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
        ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'staff', 'manager'));
        """,
        connection))
    {
        await command.ExecuteNonQueryAsync();
    }

    var seed = new AppUser(Guid.NewGuid(), administratorEmail, administratorName, "admin", true, "");
    var passwordHash = hasher.HashPassword(seed, administratorPassword);
    await using (var command = new NpgsqlCommand(
        "INSERT INTO users (id, email, display_name, password_hash, role, active) VALUES (@id, @email, @name, @password_hash, 'admin', TRUE) ON CONFLICT (email) DO NOTHING",
        connection))
    {
        command.Parameters.AddWithValue("id", NpgsqlDbType.Uuid, seed.Id);
        command.Parameters.AddWithValue("email", administratorEmail);
        command.Parameters.AddWithValue("name", seed.DisplayName);
        command.Parameters.AddWithValue("password_hash", passwordHash);
        await command.ExecuteNonQueryAsync();
    }

    await using (var command = new NpgsqlCommand("SELECT role FROM users WHERE email = @email", connection))
    {
        command.Parameters.AddWithValue("email", administratorEmail);
        var role = (string?)await command.ExecuteScalarAsync();
        if (role != "admin")
        {
            throw new InvalidOperationException("The configured initial administrator email already belongs to a non-administrator account.");
        }
    }
}

static string? ResolveOrdersConnectionString(IConfiguration configuration)
{
    var connectionString = configuration.GetConnectionString("Orders");
    if (!string.IsNullOrWhiteSpace(connectionString))
    {
        return connectionString;
    }

    var databaseUrl = configuration["DATABASE_URL"];
    if (string.IsNullOrWhiteSpace(databaseUrl))
    {
        return null;
    }
    if (!Uri.TryCreate(databaseUrl, UriKind.Absolute, out var uri) ||
        (uri.Scheme != "postgres" && uri.Scheme != "postgresql"))
    {
        throw new InvalidOperationException("DATABASE_URL must be a PostgreSQL connection URL.");
    }

    var credentials = uri.UserInfo.Split(':', 2);
    var database = Uri.UnescapeDataString(uri.AbsolutePath.Trim('/'));
    if (credentials.Length != 2 || string.IsNullOrEmpty(credentials[0]) ||
        string.IsNullOrEmpty(credentials[1]) || string.IsNullOrEmpty(database))
    {
        throw new InvalidOperationException("DATABASE_URL must include a database name and credentials.");
    }

    var sslMode = SslMode.Prefer;
    foreach (var parameter in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
    {
        var parts = parameter.Split('=', 2);
        var key = Uri.UnescapeDataString(parts[0]);
        if (parts.Length != 2 || !key.Equals("sslmode", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("DATABASE_URL contains an unsupported query parameter.");
        }

        sslMode = Uri.UnescapeDataString(parts[1]).ToLowerInvariant() switch
        {
            "disable" => SslMode.Disable,
            "allow" => SslMode.Allow,
            "prefer" => SslMode.Prefer,
            "require" => SslMode.Require,
            "verify-ca" => SslMode.VerifyCA,
            "verify-full" => SslMode.VerifyFull,
            _ => throw new InvalidOperationException("DATABASE_URL contains an unsupported sslmode.")
        };
    }

    return new NpgsqlConnectionStringBuilder
    {
        Host = uri.Host,
        Port = uri.Port > 0 ? uri.Port : 5432,
        Database = database,
        Username = Uri.UnescapeDataString(credentials[0]),
        Password = Uri.UnescapeDataString(credentials[1]),
        SslMode = sslMode
    }.ConnectionString;
}

static async Task<AppUser?> GetCurrentUserAsync(
    HttpContext context,
    NpgsqlDataSource database,
    CancellationToken cancellationToken)
{
    if (!context.Request.Cookies.TryGetValue("adent_session", out var token) || string.IsNullOrEmpty(token))
    {
        return null;
    }

    await using var connection = await database.OpenConnectionAsync(cancellationToken);
    await using var command = new NpgsqlCommand(
        """
        SELECT users.id, users.email, users.display_name, users.role, users.active
        FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = @token_hash
          AND sessions.expires_at > now()
          AND users.active = TRUE
        """,
        connection);
    command.Parameters.AddWithValue("token_hash", NpgsqlDbType.Bytea, HashToken(token));
    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
    return await reader.ReadAsync(cancellationToken)
        ? new AppUser(reader.GetGuid(0), reader.GetString(1), reader.GetString(2), reader.GetString(3), reader.GetBoolean(4), "")
        : null;
}

static bool HasExpectedOrigin(HttpContext context, PublicOrigin origin)
{
    var requestOrigin = context.Request.Headers.Origin.ToString();
    return Uri.TryCreate(requestOrigin, UriKind.Absolute, out var uri) &&
        uri.Scheme == origin.Value.Scheme &&
        uri.Host.Equals(origin.Value.Host, StringComparison.OrdinalIgnoreCase) &&
        uri.Port == origin.Value.Port;
}

static CookieOptions SessionCookieOptions(HttpContext context) => new()
{
    HttpOnly = true,
    Secure = !context.RequestServices.GetRequiredService<IWebHostEnvironment>().IsDevelopment(),
    SameSite = SameSiteMode.Strict,
    Path = "/",
    IsEssential = true,
    MaxAge = TimeSpan.FromDays(14)
};

static byte[] HashToken(string token) =>
    SHA256.HashData(Encoding.UTF8.GetBytes(token));

static string? NormalizeEmail(string? email)
{
    if (string.IsNullOrWhiteSpace(email))
    {
        return null;
    }

    var normalized = email.Trim().ToLowerInvariant();
    if (normalized.Length > 254)
    {
        return null;
    }
    try
    {
        return new MailAddress(normalized).Address == normalized ? normalized : null;
    }
    catch (FormatException)
    {
        return null;
    }
}

static UserProfile ToProfile(AppUser user) =>
    new(user.Id, user.Email, user.DisplayName, user.Role, user.Active);

static OrderDto ReadOrder(NpgsqlDataReader reader)
{
    var order = JsonSerializer.Deserialize<OrderDto>(reader.GetString(0), AppJson.Options)
        ?? throw new InvalidDataException("A stored order could not be decoded.");
    var photo = reader.IsDBNull(1) ? "" : $"data:image/jpeg;base64,{Convert.ToBase64String(reader.GetFieldValue<byte[]>(1))}";
    var updatedAt = DateTime.SpecifyKind(reader.GetDateTime(2), DateTimeKind.Utc).ToString("O", CultureInfo.InvariantCulture);
    return order with { Photo = photo, UpdatedAt = updatedAt };
}

static async Task<OrderDto> InsertOrderAsync(
    NpgsqlConnection connection,
    NpgsqlTransaction? transaction,
    OrderDto order,
    byte[]? photo,
    Guid actorId,
    CancellationToken cancellationToken)
{
    var id = Guid.Parse(order.Id);
    var safeOrder = order with { Photo = "", UpdatedAt = null };
    var json = JsonSerializer.Serialize(safeOrder, AppJson.Options);
    await using var command = new NpgsqlCommand(
        """
        INSERT INTO orders (id, order_type, created_at, completed, completed_at, payload, photo, created_by, updated_by)
        VALUES (@id, @order_type, @created_at, @completed, @completed_at, @payload, @photo, @actor, @actor)
        RETURNING updated_at
        """,
        connection,
        transaction);
    AddOrderParameters(command, order, photo, actorId, id, json);
    var updatedAt = (DateTime)(await command.ExecuteScalarAsync(cancellationToken)
        ?? throw new InvalidOperationException("The new order did not return a revision."));
    return safeOrder with
    {
        Photo = photo is null ? "" : $"data:image/jpeg;base64,{Convert.ToBase64String(photo)}",
        UpdatedAt = DateTime.SpecifyKind(updatedAt, DateTimeKind.Utc).ToString("O", CultureInfo.InvariantCulture)
    };
}

static async Task<OrderDto> UpdateOrderAsync(
    NpgsqlConnection connection,
    NpgsqlTransaction transaction,
    OrderDto order,
    byte[]? photo,
    Guid actorId,
    CancellationToken cancellationToken)
{
    var id = Guid.Parse(order.Id);
    var safeOrder = order with { Photo = "", UpdatedAt = null };
    var json = JsonSerializer.Serialize(safeOrder, AppJson.Options);
    await using var command = new NpgsqlCommand(
        """
        UPDATE orders
        SET order_type = @order_type, created_at = @created_at, completed = @completed,
            completed_at = @completed_at, payload = @payload, photo = @photo,
            updated_by = @actor, updated_at = clock_timestamp()
        WHERE id = @id
        RETURNING updated_at
        """,
        connection,
        transaction);
    AddOrderParameters(command, order, photo, actorId, id, json);
    var updatedAt = (DateTime)(await command.ExecuteScalarAsync(cancellationToken)
        ?? throw new InvalidOperationException("The updated order did not return a revision."));
    return safeOrder with
    {
        Photo = photo is null ? "" : $"data:image/jpeg;base64,{Convert.ToBase64String(photo)}",
        UpdatedAt = DateTime.SpecifyKind(updatedAt, DateTimeKind.Utc).ToString("O", CultureInfo.InvariantCulture)
    };
}

static void AddOrderParameters(
    NpgsqlCommand command,
    OrderDto order,
    byte[]? photo,
    Guid actorId,
    Guid id,
    string json)
{
    command.Parameters.AddWithValue("id", NpgsqlDbType.Uuid, id);
    command.Parameters.AddWithValue("order_type", order.Type);
    command.Parameters.AddWithValue("created_at", NpgsqlDbType.Date, OrderValidation.ToDate(order.CreatedAt));
    command.Parameters.AddWithValue("completed", order.Completed);
    object completedAt = order.Completed ? OrderValidation.ToDate(order.CompletedAt) : DBNull.Value;
    command.Parameters.AddWithValue("completed_at", NpgsqlDbType.Date, completedAt);
    command.Parameters.AddWithValue("payload", NpgsqlDbType.Jsonb, json);
    command.Parameters.AddWithValue("photo", NpgsqlDbType.Bytea, (object?)photo ?? DBNull.Value);
    command.Parameters.AddWithValue("actor", NpgsqlDbType.Uuid, actorId);
}

public sealed record LoginRequest(string? Email, string? Password);
public sealed record ChangePasswordRequest(string? CurrentPassword, string? NewPassword);
public sealed record CreateUserRequest(string? Email, string? DisplayName, string? Password, string? Role);
public sealed record SetUserActiveRequest(bool Active);
public sealed record PushSubscriptionRequest(string? Endpoint, string? P256dh, string? Auth, string? Language);
public sealed record PushSubscriptionDeleteRequest(string? Endpoint);
public sealed record PushConfiguration(bool Enabled, string? PublicKey);
public sealed record RestoreRequest(int Version, List<OrderDto>? Orders);
public sealed record UserProfile(Guid Id, string Email, string DisplayName, string Role, bool Active);
public sealed record AppUser(Guid Id, string Email, string DisplayName, string Role, bool Active, string PasswordHash);
public sealed record PublicOrigin(Uri Value);
public sealed record OrderItemDto(string? Reference, int Units);
public sealed record OrderChanged(string Change, string OrderId, Guid ActorId);

public sealed record OrderDto
{
    public string Id { get; init; } = "";
    public string Type { get; init; } = "";
    public string CreatedAt { get; init; } = "";
    public bool Completed { get; init; }
    public string CompletedAt { get; init; } = "";
    public string? Dentist { get; init; }
    public string? Patient { get; init; }
    public string? Brand { get; init; }
    public OrderItemDto[]? Items { get; init; }
    public string? Product { get; init; }
    public string? Reference { get; init; }
    public int Quantity { get; init; }
    public string? Details { get; init; }
    public string? Photo { get; init; }
    public bool Urgent { get; init; }
    public string? UpdatedAt { get; init; }
}

public sealed record WebPushOptions(string? Subject, string? PublicKey, string? PrivateKey)
{
    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(Subject) &&
        !string.IsNullOrWhiteSpace(PublicKey) &&
        !string.IsNullOrWhiteSpace(PrivateKey);

    public bool IsPartiallyConfigured =>
        new[] { Subject, PublicKey, PrivateKey }.Any(value => !string.IsNullOrWhiteSpace(value)) &&
        !IsConfigured;
}

public static class AppJson
{
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);
}

public sealed class RealtimeHub
{
    private readonly System.Collections.Concurrent.ConcurrentDictionary<Guid, RealtimeSubscriber> _subscribers = new();

    public (Guid Id, ChannelReader<string> Reader) Subscribe(Guid userId, byte[] tokenHash)
    {
        var id = Guid.NewGuid();
        var channel = Channel.CreateBounded<string>(new BoundedChannelOptions(16)
        {
            FullMode = BoundedChannelFullMode.DropOldest,
            SingleReader = true,
            SingleWriter = false
        });
        _subscribers[id] = new RealtimeSubscriber(userId, tokenHash.ToArray(), channel);
        return (id, channel.Reader);
    }

    public void Unsubscribe(Guid id)
    {
        if (_subscribers.TryRemove(id, out var subscriber))
        {
            subscriber.Channel.Writer.TryComplete();
        }
    }

    public void Publish(OrderChanged change)
    {
        var message = JsonSerializer.Serialize(change, AppJson.Options);
        foreach (var subscriber in _subscribers.Values)
        {
            subscriber.Channel.Writer.TryWrite(message);
        }
    }

    public void CloseOtherSessions(Guid userId, byte[] currentTokenHash)
    {
        var message = JsonSerializer.Serialize(new OrderChanged("session-expired", "", userId), AppJson.Options);
        foreach (var subscriber in _subscribers.Values)
        {
            if (subscriber.UserId == userId &&
                !CryptographicOperations.FixedTimeEquals(subscriber.TokenHash, currentTokenHash))
            {
                subscriber.Channel.Writer.TryWrite(message);
                subscriber.Channel.Writer.TryComplete();
            }
        }
    }

    public void CloseUserSessions(Guid userId)
    {
        var message = JsonSerializer.Serialize(new OrderChanged("session-expired", "", userId), AppJson.Options);
        foreach (var subscriber in _subscribers.Values)
        {
            if (subscriber.UserId == userId)
            {
                subscriber.Channel.Writer.TryWrite(message);
                subscriber.Channel.Writer.TryComplete();
            }
        }
    }

    private sealed record RealtimeSubscriber(Guid UserId, byte[] TokenHash, Channel<string> Channel);
}
