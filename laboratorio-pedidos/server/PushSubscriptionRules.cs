public static class PushSubscriptionRules
{
    public static bool IsAllowedEndpoint(string? endpoint)
    {
        if (string.IsNullOrWhiteSpace(endpoint) || endpoint.Length > 2048 ||
            !Uri.TryCreate(endpoint, UriKind.Absolute, out var uri) ||
            uri.Scheme != Uri.UriSchemeHttps || !uri.IsDefaultPort ||
            !string.IsNullOrEmpty(uri.UserInfo))
        {
            return false;
        }

        var host = uri.IdnHost;
        return host.Equals("fcm.googleapis.com", StringComparison.OrdinalIgnoreCase) ||
            host.Equals("updates.push.services.mozilla.com", StringComparison.OrdinalIgnoreCase);
    }

    public static bool IsBase64Url(string? value, int minimumLength, int maximumLength) =>
        value is not null &&
        value.Length >= minimumLength &&
        value.Length <= maximumLength &&
        value.All(character =>
            character is >= 'A' and <= 'Z' or
            >= 'a' and <= 'z' or
            >= '0' and <= '9' or '-' or '_');

    public static bool IsSupportedLanguage(string? language) =>
        language is null or "fr" or "es" or "en";
}
