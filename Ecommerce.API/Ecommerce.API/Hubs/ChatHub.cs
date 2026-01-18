using Ecommerce.API.DTOs;
using Ecommerce.API.Entities.Chats;
using Ecommerce.API.Entities.Users;
using Ecommerce.API.Models;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace Ecommerce.API.Hubs
{
    public class ChatHub : Hub
    {
        private static readonly ConcurrentDictionary<string, UserInfo> Users = new();
        private static readonly ConcurrentDictionary<string, List<ChatMessage>> PendingMessages = new();

        public override async Task OnConnectedAsync()
        {
            Console.WriteLine($"User connected: {Context.ConnectionId}");
            await base.OnConnectedAsync();
        }

        public async Task AddUser(string userId)
        {
            var userInfo = new UserInfo { UserId = userId, ConnectionId = Context.ConnectionId };

            // Remove existing entry if any
            Users.TryRemove(userId, out _);
            Users.TryAdd(userId, userInfo);

            await Clients.All.SendAsync("GetUsers", Users.Values.ToList());

            // Send pending messages to this user
            if (PendingMessages.TryGetValue(userId, out var msgs))
            {
                await Clients.Caller.SendAsync("GetMessage", msgs);
                PendingMessages.TryRemove(userId, out _);
            }
        }

        public async Task SendMessage(ChatMessage message)
        {
            // Assign ID for seen tracking
            message.Id = Guid.NewGuid().ToString();

            if (Users.TryGetValue(message.ReceiverId, out var receiver))
            {
                // Send directly to receiver's connection
                await Clients.Client(receiver.ConnectionId).SendAsync("GetMessage", message);
            }
            else
            {
                // Store pending if receiver offline
                if (!PendingMessages.ContainsKey(message.ReceiverId))
                    PendingMessages[message.ReceiverId] = new List<ChatMessage>();
                PendingMessages[message.ReceiverId].Add(message);
            }

            // Notify sender (optional, for delivery status)
            await Clients.Caller.SendAsync("GetMessage", message);
        }

        public async Task MessageSeen(string senderId, string receiverId, string messageId)
        {
            if (Users.TryGetValue(senderId, out var sender))
            {
                // Update seen status in pending/sent (simplified - in prod, use DB)
                // Here we just notify sender
                await Clients.Client(sender.ConnectionId).SendAsync("MessageSeen", senderId, receiverId, messageId);
            }
        }

        public async Task UpdateLastMessage(LastMessageSocketDto data)
        {
            await Clients.All.SendAsync("GetLastMessage", data.LastMessage, data.LastMessageId);
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            Console.WriteLine($"User disconnected: {Context.ConnectionId}");

            // Remove user
            var userToRemove = Users.Values.FirstOrDefault(u => u.ConnectionId == Context.ConnectionId);
            if (userToRemove != null)
            {
                Users.TryRemove(userToRemove.UserId, out _);
                await Clients.All.SendAsync("GetUsers", Users.Values.ToList());
            }

            await base.OnDisconnectedAsync(exception);
        }
    }
} 
