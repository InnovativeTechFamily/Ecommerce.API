import axios from "axios";
import React, { useEffect, useRef, useState, useCallback } from "react";
import { backend_url, server, soketEndPoint, getUserInfoEndpoint, getAllConversationCellerEnspoint, getAllMessages, createNewMessage, updateLastConversationEnspoint } from "../../server";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { AiOutlineArrowRight, AiOutlineSend } from "react-icons/ai";
import styles from "../../styles/styles";
import { TfiGallery } from "react-icons/tfi";
import { format } from "timeago.js";
import * as signalR from "@microsoft/signalr"; // SignalR client

const DashboardMessages = () => {
  const { seller, isLoading } = useSelector((state) => state.seller);
  const [conversations, setConversations] = useState([]);
  const [arrivalMessage, setArrivalMessage] = useState(null);
  const [currentChat, setCurrentChat] = useState();
  const [messages, setMessages] = useState([]);
  const [userData, setUserData] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [activeStatus, setActiveStatus] = useState(false);
  const [images, setImages] = useState();
  const [open, setOpen] = useState(false);
  const scrollRef = useRef(null);
  const connectionRef = useRef(null); // SignalR connection ref

  // Initialize SignalR connection
  useEffect(() => {
    if (!seller) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${soketEndPoint}` || "https://localhost:7252/") // Your SignalR hub endpoint
      .withAutomaticReconnect()
      .build();

    connectionRef.current = connection;

    // Listen for incoming messages (matches backend "GetMessage")
    connection.on("GetMessage", (data) => {
      setArrivalMessage({
        sender: data.senderId,
        text: data.text,
        images: data.images,
        createdAt: Date.now(),
      });
    });

    // Listen for online users (matches backend "GetUsers")
    connection.on("GetUsers", (data) => {
      setOnlineUsers(data);
    });

    // Listen for message seen status
    connection.on("MessageSeen", (senderId, receiverId, messageId) => {
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, seen: true } : msg
      ));
    });

    // Start connection and add seller as user
    connection.start().then(() => {
      connection.invoke("AddUser", seller.id.toString());
    }).catch(err => console.error("SignalR connection error:", err));

    return () => {
      connection.stop();
    };
  }, [seller]);

  // Handle arrival messages
  useEffect(() => {
    arrivalMessage &&
      currentChat?.members.includes(arrivalMessage.sender) &&
      setMessages((prev) => [...prev, arrivalMessage]);
  }, [arrivalMessage, currentChat]);

  // Get conversations - unchanged
  useEffect(() => {
    const getConversation = async () => {
      try {
        const response = await axios.get(
          `${getAllConversationCellerEnspoint}/${seller?.id}`,
          { withCredentials: true }
        );
        setConversations(response.data.conversations);
      } catch (error) {
        console.log(error);
      }
    };
    getConversation();
  }, [seller, messages]);

  const onlineCheck = (chat) => {
    const chatMembers = chat.members.find((member) => member !== seller?.id);
    const online = onlineUsers.find((user) => user.userId === chatMembers);
    return online ? true : false;
  };

  // Get messages - unchanged
  useEffect(() => {
    const getMessage = async () => {
      try {
        const response = await axios.get(`${getAllMessages}/${currentChat?.id}`);
        setMessages(response.data.messages);
      } catch (error) {
        console.log(error);
      }
    };
    if (currentChat) getMessage();
  }, [currentChat]);

  // Updated send message handler
  const sendMessageHandler = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !connectionRef.current) return;

    const receiverId = currentChat.members.find((member) => member !== seller.id);

    // Send via SignalR (matches backend SendMessage)
    await connectionRef.current.invoke("SendMessage", {
      senderId: seller.id.toString(),
      receiverId,
      text: newMessage,
      images: null
    });

    // Save to database
    const message = {
      sender: seller.id.toString(),
      text: newMessage,
      conversationId: currentChat.id,
    };

    try {
      const res = await axios.post(`${createNewMessage}`, message);
      setMessages([...messages, res.data.message]);
      updateLastMessage();
      setNewMessage("");
    } catch (error) {
      console.log(error);
    }
  };

  const updateLastMessage = async () => {
    if (connectionRef.current) {
      await connectionRef.current.invoke("UpdateLastMessage", {
        lastMessage: newMessage,
        lastMessageId: seller.id.toString()
      });
    }

    await axios.put(`${updateLastConversationEnspoint}/${currentChat.id}`, {
      lastMessage: newMessage,
      lastMessageId: seller.id.toString(),
    }).catch((error) => {
      console.log(error);
    });
  };

  const handleImageUpload = async (e) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.readyState === 2) {
        setImages(reader.result);
        imageSendingHandler(reader.result);
      }
    };
    reader.readAsDataURL(e.target.files[0]);
  };

  const imageSendingHandler = async (imageData) => {
    if (!connectionRef.current) return;

    const receiverId = currentChat.members.find((member) => member !== seller.id);

    // Send image via SignalR
    await connectionRef.current.invoke("SendMessage", {
      senderId: seller.id.toString(),
      receiverId,
      text: "",
      images: [imageData]
    });

    // Save to database
    try {
      await axios.post(`${createNewMessage}`, {
        images: imageData,
        sender: seller.id.toString(),
        text: "",
        conversationId: currentChat.id,
      }).then((res) => {
        setImages(null);
        setMessages([...messages, res.data.message]);
        updateLastMessageForImage();
      });
    } catch (error) {
      console.log(error);
    }
  };

  const updateLastMessageForImage = async () => {
    await axios.put(`${updateLastConversationEnspoint}/${currentChat.id}`, {
      lastMessage: "Photo",
      lastMessageId: seller.id.toString(),
    });
  };

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="w-[90%] bg-white m-5 h-[85vh] overflow-y-scroll rounded">
      {!open && (
        <>
          <h1 className="text-center text-[30px] py-3 font-Poppins">All Messages</h1>
          {conversations?.map((item, index) => (
            <MessageList
              data={item}
              key={index}
              index={index}
              setOpen={setOpen}
              setCurrentChat={setCurrentChat}
              me={seller.id}
              setUserData={setUserData}
              userData={userData}
              online={onlineCheck(item)}
              setActiveStatus={setActiveStatus}
              isLoading={isLoading}
            />
          ))}
        </>
      )}
      {open && (
        <SellerInbox
          setOpen={setOpen}
          newMessage={newMessage}
          setNewMessage={setNewMessage}
          sendMessageHandler={sendMessageHandler}
          messages={messages}
          sellerId={seller.id}
          userData={userData}
          activeStatus={activeStatus}
          scrollRef={scrollRef}
          handleImageUpload={handleImageUpload}
        />
      )}
    </div>
  );
};

// MessageList and SellerInbox components remain IDENTICAL - NO CHANGES NEEDED
const MessageList = ({ data, index, setOpen, setCurrentChat, me, setUserData, userData, online, setActiveStatus, isLoading }) => {
  const [user, setUser] = useState([]);
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const handleClick = (id) => {
    navigate(`/dashboard-messages?${id}`);
    setOpen(true);
  };

  useEffect(() => {
    const userId = data.members.find((user) => user != me.toString());
    const getUser = async () => {
      try {
        const res = await axios.get(`${getUserInfoEndpoint}/${userId}`);
        setUser(res.data.user);
      } catch (error) {
        console.log(error);
      }
    };
    getUser();
  }, [me, data]);

  return (
    <div
      className={`w-full flex p-3 px-3 ${active === index ? "bg-[#00000010]" : "bg-transparent"} cursor-pointer`}
      onClick={(e) =>
        setActive(index) || handleClick(data.id) || setCurrentChat(data) || setUserData(user) || setActiveStatus(online)
      }
    >
      <div className="relative">
        <img src={`${user?.avatar?.url}`} alt="" className="w-[50px] h-[50px] rounded-full" />
        {online ? (
          <div className="w-[12px] h-[12px] bg-green-400 rounded-full absolute top-[2px] right-[2px]" />
        ) : (
          <div className="w-[12px] h-[12px] bg-[#c7b9b9] rounded-full absolute top-[2px] right-[2px]" />
        )}
      </div>
      <div className="pl-3">
        <h1 className="text-[18px]">{user?.name}</h1>
        <p className="text-[16px] text-[#000c]">
          {!isLoading && data?.lastMessageId !== user?.id ? "You:" : user?.name?.split(" ")[0] + ": "}{" "}
          {data?.lastMessage}
        </p>
      </div>
    </div>
  );
};

const SellerInbox = ({ scrollRef, setOpen, newMessage, setNewMessage, sendMessageHandler, messages, sellerId, userData, activeStatus, handleImageUpload }) => {
  // Component remains EXACTLY THE SAME
  return (
    <div className="w-full min-h-full flex flex-col justify-between">
      {/* message header */}
      <div className="w-full flex p-3 items-center justify-between bg-slate-200">
        <div className="flex">
          <img src={`${userData?.avatar?.url}`} alt="" className="w-[60px] h-[60px] rounded-full" />
          <div className="pl-3">
            <h1 className="text-[18px] font-[600]">{userData?.name}</h1>
            <h1>{activeStatus ? "Active Now" : ""}</h1>
          </div>
        </div>
        <AiOutlineArrowRight size={20} className="cursor-pointer" onClick={() => setOpen(false)} />
      </div>

      {/* messages */}
      <div className="px-3 h-[65vh] py-3 overflow-y-scroll">
        {messages?.map((item, index) => (
          <div
            className={`flex w-full my-2 ${item.sender === sellerId ? "justify-end" : "justify-start"}`}
            ref={scrollRef}
            key={index}
          >
            {item.sender !== sellerId && (
              <img src={`${userData?.avatar?.url}`} className="w-[40px] h-[40px] rounded-full mr-3" alt="" />
            )}
            {item.images && (
              <img src={`${item.images?.url}`} className="w-[300px] h-[300px] object-cover rounded-[10px] mr-2" />
            )}
            {item.text !== "" && (
              <div>
                <div className={`w-max p-2 rounded ${item.sender === sellerId ? "bg-[#000]" : "bg-[#38c776]"} text-[#fff] h-min`}>
                  <p>{item.text}</p>
                </div>
                <p className="text-[12px] text-[#000000d3] pt-1">{format(item.createdAt)}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* send message input */}
      <form aria-required={true} className="p-3 relative w-full flex justify-between items-center" onSubmit={sendMessageHandler}>
        <div className="w-[30px]">
          <input type="file" name="" id="image" className="hidden" onChange={handleImageUpload} />
          <label htmlFor="image">
            <TfiGallery className="cursor-pointer" size={20} />
          </label>
        </div>
        <div className="w-full">
          <input
            type="text"
            required
            placeholder="Enter your message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className={`${styles.input}`}
          />
          <input type="submit" value="Send" className="hidden" id="send" />
          <label htmlFor="send">
            <AiOutlineSend size={20} className="absolute right-4 top-5 cursor-pointer" />
          </label>
        </div>
      </form>
    </div>
  );
};

export default DashboardMessages;
