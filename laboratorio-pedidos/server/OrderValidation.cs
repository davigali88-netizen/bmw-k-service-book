using System.Globalization;

public static class OrderValidation
{
    public static bool TryValidate(OrderDto order, out byte[]? photo, out string? error)
    {
        photo = null;
        error = null;
        if (!Guid.TryParse(order.Id, out _) ||
            !IsDate(order.CreatedAt) ||
            (order.Type != "dental" && order.Type != "material") ||
            (order.Completed && !IsDate(order.CompletedAt)) ||
            (!order.Completed && order.CompletedAt != ""))
        {
            error = "invalid_order";
            return false;
        }

        if (order.Type == "dental")
        {
            if (!HasText(order.Dentist, 120) || !HasText(order.Patient, 120) ||
                !HasText(order.Brand, 100) || order.Items is null ||
                order.Items.Length is < 1 or > 50 ||
                order.Items.Any(item => !HasText(item.Reference, 160) || item.Units is < 1 or > 100000))
            {
                error = "invalid_dental_order";
                return false;
            }
        }
        else if (!HasText(order.Product, 160) ||
            (order.Reference?.Length ?? 0) > 160 ||
            (order.Details?.Length ?? 0) > 500 ||
            order.Quantity is < 1 or > 100000)
        {
            error = "invalid_material_order";
            return false;
        }

        if (string.IsNullOrEmpty(order.Photo))
        {
            return true;
        }
        const string prefix = "data:image/jpeg;base64,";
        if (order.Type != "material" || !order.Photo.StartsWith(prefix, StringComparison.Ordinal) ||
            order.Photo.Length > 2_500_000)
        {
            error = "invalid_photo";
            return false;
        }
        try
        {
            photo = Convert.FromBase64String(order.Photo[prefix.Length..]);
        }
        catch (FormatException)
        {
            error = "invalid_photo";
            return false;
        }
        if (photo.Length > 1_875_000 || photo.Length < 3 ||
            photo[0] != 0xff || photo[1] != 0xd8 || photo[2] != 0xff)
        {
            photo = null;
            error = "invalid_photo";
            return false;
        }

        return true;
    }

    public static DateOnly ToDate(string value) =>
        DateOnly.ParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static bool HasText(string? value, int maxLength) =>
        !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= maxLength;

    private static bool IsDate(string value) =>
        DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _);
}
