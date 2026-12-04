using System.Text.Json;
using Xunit;

public sealed class OrderAndPushTests
{
    [Fact]
    public void UrgentOrderAndPhotoAreValidatedAndPhotoBytesAreExtracted()
    {
        var image = new byte[] { 0xff, 0xd8, 0xff };
        var order = new OrderDto
        {
            Id = Guid.NewGuid().ToString(),
            Type = "material",
            CreatedAt = "2026-12-04",
            CompletedAt = "",
            Product = "Synthetic test item",
            Quantity = 1,
            Photo = $"data:image/jpeg;base64,{Convert.ToBase64String(image)}",
            Urgent = true
        };

        var isValid = OrderValidation.TryValidate(order, out var photo, out var error);

        Assert.True(isValid);
        Assert.Null(error);
        Assert.Equal(image, photo);
        var roundTrip = JsonSerializer.Deserialize<OrderDto>(
            JsonSerializer.Serialize(order, AppJson.Options),
            AppJson.Options);
        Assert.True(roundTrip?.Urgent);
    }

    [Theory]
    [InlineData("data:image/png;base64,AAAA")]
    [InlineData("data:image/jpeg;base64,AAAA")]
    public void InvalidOrNonJpegPhotosAreRejected(string photoData)
    {
        var order = new OrderDto
        {
            Id = Guid.NewGuid().ToString(),
            Type = "material",
            CreatedAt = "2026-12-04",
            CompletedAt = "",
            Product = "Synthetic test item",
            Quantity = 1,
            Photo = photoData
        };

        Assert.False(OrderValidation.TryValidate(order, out var photo, out var error));
        Assert.Null(photo);
        Assert.Equal("invalid_photo", error);
    }

    [Theory]
    [InlineData("https://fcm.googleapis.com/fcm/send/subscription", true)]
    [InlineData("https://updates.push.services.mozilla.com/wpush/v2/subscription", true)]
    [InlineData("http://fcm.googleapis.com/fcm/send/subscription", false)]
    [InlineData("https://127.0.0.1/admin", false)]
    [InlineData("https://fcm.googleapis.com.example.invalid/endpoint", false)]
    [InlineData("https://user@fcm.googleapis.com/endpoint", false)]
    public void PushEndpointsAreRestrictedToHttpsPushServices(string endpoint, bool expected)
    {
        Assert.Equal(expected, PushSubscriptionRules.IsAllowedEndpoint(endpoint));
    }

    [Fact]
    public void PushMessagesContainOrderTypeButNoPatientData()
    {
        var dental = PushNotificationContent.ForOrderType("dental", false, "fr");
        var materials = PushNotificationContent.ForOrderType("material", false, "fr");
        var spanish = PushNotificationContent.ForOrderType("material", true, "es");

        Assert.Contains("clinique", dental.Title);
        Assert.Contains("laboratoire", materials.Body);
        Assert.Contains("urgente", spanish.Title);
        Assert.DoesNotContain("Patient", JsonSerializer.Serialize(dental));
        Assert.DoesNotContain("Dentiste", JsonSerializer.Serialize(dental));
    }

    [Theory]
    [InlineData("fr", true)]
    [InlineData("es", true)]
    [InlineData("en", true)]
    [InlineData("de", false)]
    public void PushSubscriptionsAcceptOnlySupportedLanguages(string language, bool expected)
    {
        Assert.Equal(expected, PushSubscriptionRules.IsSupportedLanguage(language));
    }

    [Fact]
    public void PushIsDisabledUntilEveryVapidSettingIsPresent()
    {
        Assert.False(new WebPushOptions(null, null, null).IsConfigured);
        Assert.True(new WebPushOptions(null, "public", "private").IsPartiallyConfigured);
        Assert.True(new WebPushOptions("mailto:lab@example.test", "public", "private").IsConfigured);
    }
}
