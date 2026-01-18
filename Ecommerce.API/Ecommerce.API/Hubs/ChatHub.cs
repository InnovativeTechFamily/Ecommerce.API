using Ecommerce.API.Entities.Chats;
using Ecommerce.API.Entities.Users;
using Ecommerce.API.Models;
using Microsoft.AspNetCore.SignalR;

namespace Ecommerce.API.Hubs
{
    public class ChatHub : Hub
    {
        private static List<UserConnection> Users = new();
        private static Dictionary<string, List<RealtimeMessage>> Messages = new();

        // Add User
        public async Task AddUser(string userId)
        {
            if (!Users.Any(u => u.UserId == userId))
            {
                Users.Add(new UserConnection
                {
                    UserId = userId,
                    ConnectionId = Context.ConnectionId
                });
            }

            await Clients.All.SendAsync("getUsers", Users);
        }

        // Send Message
        public async Task SendMessage(string senderId, string receiverId, string text, List<string> images)
        {
            var message = new RealtimeMessage
            {
                SenderId = senderId,
                ReceiverId = receiverId,
                Text = text,
                Images = images
            };

            if (!Messages.ContainsKey(receiverId))
                Messages[receiverId] = new List<RealtimeMessage>();

            Messages[receiverId].Add(message);

            var user = Users.FirstOrDefault(u => u.UserId == receiverId);

            if (user != null)
            {
                await Clients.Client(user.ConnectionId)
                             .SendAsync("getMessage", message);
            }
        }

        // Message Seen
        public async Task MessageSeen(string senderId, string receiverId, Guid messageId)
        {
            if (Messages.ContainsKey(senderId))
            {
                var message = Messages[senderId]
                    .FirstOrDefault(m => m.Id == messageId && m.ReceiverId == receiverId);

                if (message != null)
                {
                    message.Seen = true;

                    var sender = Users.FirstOrDefault(u => u.UserId == senderId);
                    if (sender != null)
                    {
                        await Clients.Client(sender.ConnectionId)
                                     .SendAsync("messageSeen", new
                                     {
                                         senderId,
                                         receiverId,
                                         messageId
                                     });
                    }
                }
            }
        }

        // Update Last Message
        public async Task UpdateLastMessage(string lastMessage, string lastMessagesId)
        {
            await Clients.All.SendAsync("getLastMessage", new
            {
                lastMessage,
                lastMessagesId
            });
        }

        // Disconnect
        public override async Task OnDisconnectedAsync(Exception exception)
        {
            Users.RemoveAll(u => u.ConnectionId == Context.ConnectionId);
            await Clients.All.SendAsync("getUsers", Users);
            await base.OnDisconnectedAsync(exception);
        }
    }
}
