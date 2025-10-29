import { WebSocketServer } from 'ws';
import fs from 'fs'
import { getLogFilePath, readLastNLines } from '../../logFileHandler.js';
/**
 * Initialize WebSocket server
 * @param {http.Server} server - Node HTTP server
 * @returns {WebSocket.Server}
 */

const N = 5;
export const initiWebSocketServer = async (server, pathFilter)  => {
    const webSocketServer = new WebSocketServer({ noServer: true });

    server.on('upgrade', (request, socket, head) => {
        if (request.url === pathFilter) {
            webSocketServer.handleUpgrade(request, socket, head, (ws) => {
                webSocketServer.emit('connection', ws, request);
          });
        } else {
          socket.destroy(); // reject other paths
        }
      });
    const logFilePath = getLogFilePath();
    

    let watcher;
    let lastKnownSize = await fs.promises.stat(logFilePath).then(stats => stats.size);

    const startWatcher = () => {
        if(watcher) {
            watcher.close();
        }

        if(!fs.existsSync(logFilePath)) {
            console.log(`File ${logFilePath} does not exist. Cannot not watch non-existent file.`);
            return;
        }


       
        watcher = fs.watch(logFilePath, (event, filename) => {
            if(event === 'change') {
                fs.stat(logFilePath, (error, stats)=> {
                    if(error) {
                        console.error(`Error in reading stats of file ${logFilePath}`);
                        return;
                    }

                    const currentFileSize = stats.size;
                    if(currentFileSize > lastKnownSize) {
                        const stream = fs.createReadStream(logFilePath, {start: lastKnownSize, end: currentFileSize});
                        
                        stream.on('data', (chunk) => {
                            const payload = chunk.toString('utf-8');
                            webSocketServer.broadcast(payload);

                        })
                    }

                    else if (lastKnownSize > currentFileSize) {
                        console.log('Log file truncated');
                    }

                    lastKnownSize = currentFileSize;
                })
            }

            if(event == 'rename') {
                console.log('Log file was renamed/moved. Restarting the watcher...');
                const waitForFile = () => {
                    if (fs.existsSync(logFilePath)) {
                        console.log('New log file detected, restarting watcher');
                        lastKnownSize = 0;
                        startWatcher();
                    } else {
                        // retry after 100ms until the new file exists
                        setTimeout(waitForFile, 100);
                    }
                };
                waitForFile();
                return;
            }

        })

        watcher.on('error', (err) => {
            console.error('File watcher encountered an error:', err);
        });

       
    }


    // broadcast messages to all clients 
    webSocketServer.broadcast = (message) => {
        webSocketServer.clients.forEach((client) => {
            if(client.readyState === 1) {
                client.send(message);
            }
        })

    }



    // handle connections 
    webSocketServer.on('connection', async (ws) => {
        console.log('Client connected');

        try {
            const payload = await readLastNLines(N);
            ws.send(payload);

        } catch(error) {
            console.log('Error in sending lastNLines payload to client:', error);
            ws.send('Error: Could not read log file.');
        }

        
        ws.on('close', () => console.log('Client disconnected'));
        ws.on('error', err => console.error('WebSocket error:', err));

    })
    // Initial start of the watcher.
    startWatcher();

    return webSocketServer;
}
