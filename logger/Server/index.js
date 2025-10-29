import express from 'express';
import http from 'http'
import path from 'path'
import { fileURLToPath } from 'url'
import { appendLogMessages } from '../logFileHandler.js';
import { initiWebSocketServer } from './wsServer/wsHandler.js';

const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

setInterval(() => { appendLogMessages(`hello there! ${Math.random()}`)}, 5000);
const app = express();
app.use('/log', express.static('/Users/bhavyadawra/learning/websockets/logger/Client'));
// app.use(express.static('/Users/bhavyadawra/learning/websockets/logger/Client'));

const httpServer = http.createServer(app);

await initiWebSocketServer(httpServer, '/log');


httpServer.listen(PORT, () => {
    console.log(`Server is listening to port : ${PORT}`)
})





