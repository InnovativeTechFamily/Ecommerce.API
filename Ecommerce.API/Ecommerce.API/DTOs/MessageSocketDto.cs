namespace Ecommerce.API.DTOs
{
    public class MessageSocketDto
    {
        public string? MessageId { get; set; }
        public string SenderId { get; set; }
        public string ReceiverId { get; set; }
        public string? Text { get; set; }
        public string? Images { get; set; }
        public bool Seen { get; set; }
    }
    public class MessageSeenDto
    {
        public string SenderId { get; set; }
        public string ReceiverId { get; set; }
        public string MessageId { get; set; }
    }
    public class UserInfo
    {
        public string UserId { get; set; } = string.Empty;
        public string ConnectionId { get; set; } = string.Empty;
    }

    public class ChatMessage
    {
        public string? SenderId { get; set; }
        public string? ReceiverId { get; set; }
        public string? Text { get; set; }
        public string[]? Images { get; set; }
        public bool Seen { get; set; } = false;
        public string? Id { get; set; } // Add unique ID if needed for seen tracking
    }

}
