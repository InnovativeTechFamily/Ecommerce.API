namespace Ecommerce.API.Models
{
    public class RealtimeMessage
    {
        public string SenderId { get; set; }
        public string ReceiverId { get; set; }
        public string Text { get; set; }
        public List<string> Images { get; set; }
        public bool Seen { get; set; } = false;
        public Guid Id { get; set; } = Guid.NewGuid();
    }
}
