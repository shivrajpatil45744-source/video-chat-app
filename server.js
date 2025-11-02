const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');


const app = express();
const server = http.createServer(app);
const io = new Server(server);


app.use(express.static(path.join(__dirname, 'public')));


// Simple in-memory rooms map -> set of socket ids
const rooms = new Map();


io.on('connection', socket => {
console.log('socket connected', socket.id);


socket.on('join-room', roomId => {
console.log(`${socket.id} joining ${roomId}`);
socket.join(roomId);


// add to rooms map
if (!rooms.has(roomId)) rooms.set(roomId, new Set());
rooms.get(roomId).add(socket.id);


// notify others in room that a new user joined
socket.to(roomId).emit('user-joined', socket.id);


// send back current participants to the new user
const participants = Array.from(rooms.get(roomId)).filter(id => id !== socket.id);
socket.emit('participants', participants);
});


socket.on('signal', ({ to, from, data }) => {
// pass signaling data to target socket
io.to(to).emit('signal', { from, data });
});


socket.on('chat-message', ({ roomId, message, name }) => {
// broadcast chat message to room
io.to(roomId).emit('chat-message', { id: socket.id, message, name, time: Date.now() });
});


socket.on('disconnecting', () => {
const joined = Array.from(socket.rooms).filter(r => r !== socket.id);
joined.forEach(roomId => {
if (rooms.has(roomId)) {
rooms.get(roomId).delete(socket.id);
socket.to(roomId).emit('user-left', socket.id);
if (rooms.get(roomId).size === 0) rooms.delete(roomId);
}
});
});


socket.on('disconnect', () => {
console.log('socket disconnected', socket.id);
});
});


const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));