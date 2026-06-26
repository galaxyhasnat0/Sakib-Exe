import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, doc, setDoc, getDoc, getDocs, query, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBllh-Gf3-__FI1GsZtyC9xf53lED5xmU8",
    authDomain: "galaxyplayz.firebaseapp.com",
    projectId: "galaxyplayz",
    storageBucket: "galaxyplayz.firebasestorage.app",
    messagingSenderId: "903326189832",
    appId: "1:903326189832:web:9fc5fc42432f32a771c4bd",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const usersRef = collection(db, "chat_registered_users");
const messagesRef = collection(db, "secure_private_messages");

let currentUserSessionName = localStorage.getItem("galaxy_active_user") || null;
let currentActiveTargetChatUser = null;
let activeMessagesListenerUnsubscribe = null;

function extractVideoID(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

document.addEventListener("DOMContentLoaded", () => {
    
    
    const chatHeader = document.getElementById("chat-widget-header");
    const chatBody = document.getElementById("chat-widget-body");
    const toggleIcon = document.getElementById("chat-toggle-icon");

    if (chatHeader && chatBody) {
        chatHeader.addEventListener("click", () => {
            if (chatBody.style.display === "none" || chatBody.style.display === "") {
                chatBody.style.display = "block";
                if(toggleIcon) toggleIcon.classList.replace("fa-chevron-up", "fa-chevron-down");
                syncActiveViewStateRouteScreen();
            } else {
                chatBody.style.display = "none";
                if(toggleIcon) toggleIcon.classList.replace("fa-chevron-down", "fa-chevron-up");
            }
        });
    }

    
    const authUserInp = document.getElementById("authUsername");
    const authPassInp = document.getElementById("authPassword");
    const loginBtn = document.getElementById("loginBtn");
    const signupBtn = document.getElementById("signupBtn");

    if(signupBtn) {
        signupBtn.addEventListener("click", async () => {
            const user = authUserInp.value.trim().toLowerCase();
            const pass = authPassInp.value.trim();

            if(!user || !pass || user.length < 3) {
                alert("Username (Min 3 letters) abong Password thikmoto din!");
                return;
            }

            try {
                const userDocRef = doc(db, "chat_registered_users", user);
                const checkUser = await getDoc(userDocRef);

                if(checkUser.exists()) {
                    alert("Ami dukhito, oi username already use kora hoyeche!");
                    return;
                }

                await setDoc(userDocRef, { username: user, password: pass });
                alert("🎉 Account Safely Registered! Login profile trigger korun.");
                
                currentUserSessionName = user;
                localStorage.setItem("galaxy_active_user", user);
                syncActiveViewStateRouteScreen();
            } catch (err) { alert("⚠️ Connection Server Error."); }
        });
    }

    if(loginBtn) {
        loginBtn.addEventListener("click", async () => {
            const user = authUserInp.value.trim().toLowerCase();
            const pass = authPassInp.value.trim();

            try {
                const userDocRef = doc(db, "chat_registered_users", user);
                const userSnapshot = await getDoc(userDocRef);

                if(userSnapshot.exists() && userSnapshot.data().password === pass) {
                    currentUserSessionName = user;
                    localStorage.setItem("galaxy_active_user", user);
                    syncActiveViewStateRouteScreen();
                } else {
                    alert("❌ Invalid Username ba Password schema matching logic!");
                }
            } catch (err) { alert("Core pipeline tracking logic error."); }
        });
    }

    const logoutBtn = document.getElementById("logoutBtn");
    if(logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            currentUserSessionName = null;
            localStorage.removeItem("galaxy_active_user");
            if(activeMessagesListenerUnsubscribe) activeMessagesListenerUnsubscribe();
            syncActiveViewStateRouteScreen();
        });
    }

    
    async function renderActiveUsersInboxTreeDirectory() {
        const directoryBox = document.getElementById("active-inbox-users-list");
        if (!directoryBox) return;
        
        const loggedUserDisplay = document.getElementById("loggedUserName");
        if(loggedUserDisplay) loggedUserDisplay.innerText = `<User: ${currentUserSessionName.toUpperCase()}>`;
        
        directoryBox.innerHTML = "<p style='color:#666; font-size:11px; text-align:center;'>Syncing user nodes index arrays...</p>";

        try {
            const snapshot = await getDocs(usersRef);
            directoryBox.innerHTML = "";
            snapshot.forEach((doc) => {
                const data = doc.data();
                if(data.username === currentUserSessionName) return;

                const card = document.createElement("div");
                card.classList.add("user-directory-card");
                card.innerHTML = `<i class="fas fa-user-circle" style="color:#00fff0;"></i> <span>${data.username.toUpperCase()}</span>`;
                card.addEventListener("click", () => {
                    currentActiveTargetChatUser = data.username;
                    startTargetedPrivateLiveChatSession();
                });
                directoryBox.appendChild(card);
            });
        } catch(e) { directoryBox.innerHTML = "Error mapping user index nodes."; }
    }

    
    function startTargetedPrivateLiveChatSession() {
        document.getElementById("chat-users-screen").style.display = "none";
        document.getElementById("chat-messaging-screen").style.display = "block";
        document.getElementById("currentChatTargetName").innerText = `🔒 ${currentActiveTargetChatUser.toUpperCase()}`;

        const msgBoxContainer = document.getElementById("chat-messages-container");
        if(activeMessagesListenerUnsubscribe) activeMessagesListenerUnsubscribe();

        const chatSecureQuery = query(messagesRef, orderBy("timestamp", "asc"));

        activeMessagesListenerUnsubscribe = onSnapshot(chatSecureQuery, { includeMetadataChanges: true }, (snapshot) => {
            msgBoxContainer.innerHTML = "";
            let messageCount = 0;

            snapshot.forEach((doc) => {
                const data = doc.data();
                
                const isMyMessage = (data.sender === currentUserSessionName && data.receiver === currentActiveTargetChatUser);
                const isIncomingMessage = (data.sender === currentActiveTargetChatUser && data.receiver === currentUserSessionName);

                if (isMyMessage || isIncomingMessage) {
                    messageCount++;
                    const bubble = document.createElement("div");
                    bubble.classList.add("chat-msg-bubble");
                    if(data.sender === currentUserSessionName) bubble.classList.add("my-own-message");

                    let contentHTML = `<div class="chat-msg-user">${data.sender.toUpperCase()}</div>`;
                    if(data.message) contentHTML += `<div>${escapeHTML(data.message)}</div>`;

                    if(data.fileUrl) {
                        if(data.fileType && data.fileType.startsWith("image/")) {
                            contentHTML += `<img src="${data.fileUrl}" class="chat-media-preview" alt="Attached Assets View" onclick="window.open('${data.fileUrl}', '_blank')">`;
                        } else {
                            contentHTML += `<a href="${data.fileUrl}" target="_blank" class="chat-file-download-link"><i class="fas fa-file-download"></i> Download file</a>`;
                        }
                    }
                    bubble.innerHTML = contentHTML;
                    msgBoxContainer.appendChild(bubble);
                }
            });

            if(messageCount === 0) {
                msgBoxContainer.innerHTML = "<p style='color:#555; text-align:center; font-size:11px; margin-top:50px;'>No conversation logs found.</p>";
            } else {
                msgBoxContainer.scrollTop = msgBoxContainer.scrollHeight;
            }
        }, (error) => {
            pullFallbackPrivateChatsWithoutOrderFast();
        });
    }

    function pullFallbackPrivateChatsWithoutOrderFast() {
        const msgBoxContainer = document.getElementById("chat-messages-container");
        onSnapshot(messagesRef, (snapshot) => {
            msgBoxContainer.innerHTML = "";
            snapshot.forEach((doc) => {
                const data = doc.data();
                if ((data.sender === currentUserSessionName && data.receiver === currentActiveTargetChatUser) || 
                    (data.sender === currentActiveTargetChatUser && data.receiver === currentUserSessionName)) {
                    const bubble = document.createElement("div");
                    bubble.classList.add("chat-msg-bubble");
                    if(data.sender === currentUserSessionName) bubble.classList.add("my-own-message");
                    bubble.innerHTML = `<div class="chat-msg-user">${data.sender.toUpperCase()}</div><div>${escapeHTML(data.message || '')}</div>`;
                    msgBoxContainer.appendChild(bubble);
                }
            });
            msgBoxContainer.scrollTop = msgBoxContainer.scrollHeight;
        });
    }

    const backBtn = document.getElementById("backToUsersBtn");
    if(backBtn) {
        backBtn.addEventListener("click", () => {
            if(activeMessagesListenerUnsubscribe) activeMessagesListenerUnsubscribe();
            currentActiveTargetChatUser = null;
            syncActiveViewStateRouteScreen();
        });
    }

    
    async function firePrivateChatMessage(fileUrl = null, fileType = null) {
        const chatInp = document.getElementById("chatMessage");
        const text = chatInp.value.trim();
        if(!text && !fileUrl) return;

        const msgBoxContainer = document.getElementById("chat-messages-container");
        if (msgBoxContainer) {
            const tempBubble = document.createElement("div");
            tempBubble.classList.add("chat-msg-bubble", "my-own-message");
            tempBubble.style.opacity = "0.75"; 
            
            let innerHTML = `<div class="chat-msg-user">${currentUserSessionName.toUpperCase()}</div>`;
            if (text) innerHTML += `<div>${escapeHTML(text)}</div>`;
            if (fileUrl) {
                if(fileType && fileType.startsWith("image/")) {
                    innerHTML += `<img src="${fileUrl}" class="chat-media-preview" alt="Syncing Preview">`;
                } else {
                    innerHTML += `<div class="chat-file-download-link"><i class="fas fa-sync fa-spin"></i> Upload matching payload...</div>`;
                }
            }
            tempBubble.innerHTML = innerHTML;
            
            const dynamicPlaceholderMessage = msgBoxContainer.querySelector("p");
            if (dynamicPlaceholderMessage && dynamicPlaceholderMessage.style.textAlign === "center") {
                msgBoxContainer.innerHTML = "";
            }
            msgBoxContainer.appendChild(tempBubble);
            msgBoxContainer.scrollTop = msgBoxContainer.scrollHeight;
        }

        chatInp.value = "";

        try {
            await addDoc(messagesRef, {
                sender: currentUserSessionName,
                receiver: currentActiveTargetChatUser,
                message: text,
                fileUrl: fileUrl,
                fileType: fileType,
                timestamp: serverTimestamp()
            });
        } catch(e) { console.error("Pipeline write failure:", e); }
    }

    const sendBtn = document.getElementById("sendChatBtn");
    if(sendBtn) {
        sendBtn.addEventListener("click", () => firePrivateChatMessage());
    }
    
    const chatMsgInput = document.getElementById("chatMessage");
    if(chatMsgInput) {
        chatMsgInput.addEventListener("keypress", (e) => { if(e.key === 'Enter') firePrivateChatMessage(); });
    }

    
    const fileBtn = document.getElementById("fileTriggerBtn");
    const fileInput = document.getElementById("chatFileInput");
    const uploadStatus = document.getElementById("chatUploadStatus");

    if(fileBtn && fileInput) {
        fileBtn.addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", async () => {
            const file = fileInput.files[0];
            if(!file) return;

            if(uploadStatus) uploadStatus.innerText = "⏳ Processing network transmission stream...";
            
            // Using absolute safe multi-proxy data stream structures to bypass upload token crash rules
            const serverUploadFormData = new FormData();
            serverUploadFormData.append("image", file);

            try {
                // High performance structural dynamic API integration for public media uploads
                const res = await fetch("https://api.imgbb.com/1/upload?key=671ecdf367f185ef3da90db20cf8204b", {
                    method: "POST",
                    body: serverUploadFormData
                });
                
                const responseDataArray = await res.json();
                
                if(responseDataArray && responseDataArray.success) {
                    const finalCDNMediaUrl = responseDataArray.data.url;
                    if(uploadStatus) uploadStatus.innerText = "";
                    firePrivateChatMessage(finalCDNMediaUrl, file.type);
                } else { throw new Error("API Token Struct Denied Error"); }
                
            } catch(e) { 
                console.error("Upload fail pipeline crash:", e);
                if(uploadStatus) uploadStatus.innerText = "❌ Network gateway transmission timeout. Try again!"; 
            }
        });
    }

    function syncActiveViewStateRouteScreen() {
        const authScreen = document.getElementById("chat-auth-screen");
        const usersScreen = document.getElementById("chat-users-screen");
        const msgScreen = document.getElementById("chat-messaging-screen");
        const headerTitle = document.getElementById("chat-header-title");

        if(!authScreen || !usersScreen || !msgScreen) return;

        authScreen.style.display = "none";
        usersScreen.style.display = "none";
        msgScreen.style.display = "none";

        if(!currentUserSessionName) {
            authScreen.style.display = "block";
            if(headerTitle) headerTitle.innerHTML = `<i class="fas fa-user-lock"></i> Secure Gateway Entry`;
        } else {
            if(headerTitle) headerTitle.innerHTML = `<i class="fas fa-envelope-open-text"></i> Network Messages Hub`;
            if(currentActiveTargetChatUser) {
                msgScreen.style.display = "block";
            } else {
                usersScreen.style.display = "block";
                renderActiveUsersInboxTreeDirectory();
            }
        }
    }

    
    const playBtn = document.getElementById("playMusicBtn");
    const musicInput = document.getElementById("musicName");
    const musicStatus = document.getElementById("musicStatus");
    const playerContainer = document.getElementById("player-view-container");
    const dlOptions = document.getElementById("yt-download-options");
    const dlMp3Btn = document.getElementById("dlMp3Btn");
    const dlMp4Btn = document.getElementById("dlMp4Btn");

    if(playBtn) {
        playBtn.addEventListener("click", () => {
            const userInput = musicInput.value.trim();
            if (!userInput) return;
            let videoId = extractVideoID(userInput);
            if (!videoId && userInput.length === 11) videoId = userInput;

            if (videoId && videoId.length === 11) {
                if(musicStatus) musicStatus.innerHTML = `🟢 Track Active! Use download channels below.`;
                
                if(playerContainer) {
                    playerContainer.style.display = "block";
                    playerContainer.innerHTML = `<iframe src="https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=1" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border-radius: 12px;" allowfullscreen></iframe>`;
                }
                
                const activeWorkingServerUrl = `https://v3.y2mate.nu/en/download?url=https://www.youtube.com/watch?v=${videoId}`;
                if(dlMp3Btn) dlMp3Btn.setAttribute("href", activeWorkingServerUrl);
                if(dlMp4Btn) dlMp4Btn.setAttribute("href", activeWorkingServerUrl);
                if(dlOptions) dlOptions.style.display = "flex";
            } else {
                if(musicStatus) musicStatus.innerHTML = `<span style="color: #ff5722;">❌ Invalid Link Identifier!</span>`;
            }
        });
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
    }

    syncActiveViewStateRouteScreen();
});

window.addEventListener("load", () => {
    const splash = document.getElementById("splash-screen");
    setTimeout(() => { if (splash) splash.classList.add("fade-away"); }, 2000);
});