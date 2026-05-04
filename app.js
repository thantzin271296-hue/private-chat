const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);
const fs = require("fs");

let users = {}; // userId -> {socketId, name, photo}
let messages = [];

// load old messages
if (fs.existsSync("messages.json")) {
    messages = JSON.parse(fs.readFileSync("messages.json"));
}

// serve index.html
app.get("/", (req, res) => {
    res.sendFile(__dirname + "/index.html");
});

// socket connection
io.on("connection", (socket) => {

    console.log("User connected");

    // ✅ register
    socket.on("register", (data) => {
        users[data.id] = {
            socketId: socket.id,
            name: data.name,
            photo: data.photo
        };

        // send old messages
        socket.emit("load messages", messages);

        // update user list
        io.emit("user list", users);

        console.log(data.id + " registered");
    });

    // ✅ private message
    socket.on("private message", (data) => {
        let target = users[data.to];

        // save message
        messages.push(data);
        fs.writeFileSync("messages.json", JSON.stringify(messages, null, 2));

        if (target) {
            io.to(target.socketId).emit("private message", data);

            // seen
            io.to(socket.id).emit("seen", {
                to: data.to
            });
        }
    });

    // typing
    socket.on("typing", (data) => {
        let target = users[data.to];
        if (target) {
            io.to(target.socketId).emit("typing", data);
        }
    });

    socket.on("stop typing", (data) => {
        let target = users[data.to];
        if (target) {
            io.to(target.socketId).emit("stop typing");
        }
    });

    // disconnect
    socket.on("disconnect", () => {
        for (let id in users) {
            if (users[id].socketId === socket.id) {
                delete users[id];
            }
        }

        io.emit("user list", users);
        console.log("User disconnected");
    });

}); // 👈 မင်းမပိတ်ခဲ့တာ ဒီမှာပိတ်လိုက်

// start server
http.listen(3000, () => {
    console.log("Server running on port 3000");
});
