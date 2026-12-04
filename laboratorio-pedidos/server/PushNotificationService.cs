using System.Net;
using System.Security.Cryptography;
using System.Text.Json;
using Npgsql;
using NpgsqlTypes;
using WebPush;

public sealed class PushNotificationService(
    NpgsqlDataSource database,
    WebPushClient client,
    WebPushOptions options,
    ILogger<PushNotificationService> logger)
{
    public async Task NotifyResponsibleUsersAsync(string orderType, bool urgent, CancellationToken cancellationToken)
    {
        if (!options.IsConfigured)
        {
            return;
        }

        try
        {
            await using var connection = await database.OpenConnectionAsync(cancellationToken);
            await using var command = new NpgsqlCommand(
                """
                SELECT subscriptions.endpoint, subscriptions.p256dh, subscriptions.auth, subscriptions.language
                FROM push_subscriptions AS subscriptions
                JOIN users ON users.id = subscriptions.user_id
                WHERE users.active = TRUE AND users.role IN ('admin', 'manager')
                """,
                connection);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            var subscriptions = new List<(string Endpoint, string P256dh, string Auth, string Language)>();
            while (await reader.ReadAsync(cancellationToken))
            {
                subscriptions.Add((reader.GetString(0), reader.GetString(1), reader.GetString(2), reader.GetString(3)));
            }
            await reader.CloseAsync();

            VapidDetails vapid;
            try
            {
                vapid = new VapidDetails(options.Subject!, options.PublicKey!, options.PrivateKey!);
            }
            catch (Exception exception) when (
                exception is ArgumentException or CryptographicException or FormatException)
            {
                logger.LogError(exception, "Web Push credentials are invalid.");
                return;
            }

            foreach (var item in subscriptions)
            {
                cancellationToken.ThrowIfCancellationRequested();
                try
                {
                    var message = PushNotificationContent.ForOrderType(orderType, urgent, item.Language);
                    var payload = JsonSerializer.Serialize(message, AppJson.Options);
                    await client.SendNotificationAsync(
                        new PushSubscription(item.Endpoint, item.P256dh, item.Auth),
                        payload,
                        vapid,
                        cancellationToken);
                }
                catch (WebPushException exception)
                {
                    logger.LogWarning(
                        "A push notification could not be delivered (HTTP {StatusCode}).",
                        (int)exception.StatusCode);
                    if (exception.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Gone)
                    {
                        await RemoveExpiredSubscriptionAsync(item.Endpoint, cancellationToken);
                    }
                }
                catch (HttpRequestException exception)
                {
                    logger.LogWarning(exception, "A push notification could not reach its push service.");
                }
                catch (OperationCanceledException exception) when (!cancellationToken.IsCancellationRequested)
                {
                    logger.LogWarning(exception, "A push notification timed out.");
                }
                catch (CryptographicException exception)
                {
                    logger.LogError(exception, "Web Push credentials are invalid.");
                    return;
                }
                catch (ArgumentException exception)
                {
                    logger.LogError(exception, "Web Push configuration or subscription data is invalid.");
                    return;
                }
            }
        }
        catch (NpgsqlException exception)
        {
            logger.LogError(exception, "Push subscriptions could not be loaded.");
        }
    }

    private async Task RemoveExpiredSubscriptionAsync(string endpoint, CancellationToken cancellationToken)
    {
        try
        {
            await using var connection = await database.OpenConnectionAsync(cancellationToken);
            await using var command = new NpgsqlCommand(
                "DELETE FROM push_subscriptions WHERE endpoint = @endpoint",
                connection);
            command.Parameters.AddWithValue("endpoint", NpgsqlDbType.Text, endpoint);
            await command.ExecuteNonQueryAsync(cancellationToken);
        }
        catch (NpgsqlException exception)
        {
            logger.LogWarning(exception, "An expired push subscription could not be removed.");
        }
    }
}

public sealed record PushNotificationMessage(string Title, string Body, string Url);

public static class PushNotificationContent
{
    public static PushNotificationMessage ForOrderType(string orderType, bool urgent, string? language) =>
        (language, orderType == "material", urgent) switch
        {
            ("es", true, true) => new PushNotificationMessage("Compra de laboratorio urgente", "Hay una compra de materiales urgente pendiente.", "/"),
            ("es", false, true) => new PushNotificationMessage("Pedido clínico urgente", "Hay un pedido clínico urgente pendiente.", "/"),
            ("es", true, false) => new PushNotificationMessage("Nueva compra de laboratorio", "Hay una compra de materiales pendiente.", "/"),
            ("es", false, false) => new PushNotificationMessage("Nuevo pedido clínico", "Hay un pedido clínico pendiente.", "/"),
            ("en", true, true) => new PushNotificationMessage("Urgent lab purchase", "An urgent laboratory purchase needs attention.", "/"),
            ("en", false, true) => new PushNotificationMessage("Urgent clinical order", "An urgent clinical order needs attention.", "/"),
            ("en", true, false) => new PushNotificationMessage("New lab purchase", "A laboratory purchase needs attention.", "/"),
            ("en", false, false) => new PushNotificationMessage("New clinical order", "A clinical order needs attention.", "/"),
            (_, true, true) => new PushNotificationMessage("Achat labo urgent", "Un achat urgent est à traiter.", "/"),
            (_, false, true) => new PushNotificationMessage("Commande clinique urgente", "Une commande urgente est à traiter.", "/"),
            (_, true, false) => new PushNotificationMessage("Nouvel achat labo", "Un achat pour le laboratoire est à traiter.", "/"),
            _ => new PushNotificationMessage("Nouvelle commande clinique", "Une commande clinique est à traiter.", "/")
        };
}
