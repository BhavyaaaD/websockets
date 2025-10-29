import fs from  'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_LOG_SIZE = 1e3;
let logFilePath = path.join(__dirname, 'app.log');

export const appendLogMessages = async(message)  => {
    if(fs.existsSync(logFilePath)) {
        await rotateLogFile();
    }
    
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] : ${message}\n`;

    const stream = fs.createWriteStream(logFilePath, {flags: 'a'});
    stream.write(logMessage);

    stream.on('finish', () => {
        console.log('All data has been appended to the file.');
    });
    
    stream.on('error', (err) => {
        console.error('Error appending to file:', err);
    });
    
    stream.end();


}


export const readLastNLines = async (N = 10) => {
    let fileSize = null;
    
    try  {
        fileSize = (await fs.promises.stat(logFilePath)).size;
    } catch (error) {
        console.error('Error reading log file:', error);
        return [];
    }

    if(!fileSize || fileSize == 0) return [];
    
    let fileHandler;

    try {

        fileHandler = await fs.promises.open(logFilePath, 'r');

        let buffer = Buffer.alloc(1024);
        let data = '';
        let currentFilePosition = fileSize;
        let totalLines = 0;
        
       
        while(currentFilePosition > 0 && totalLines <= N) {
            const bytesToRead = Math.min(buffer.length, currentFilePosition);
        
            await fileHandler.read(buffer, 0, bytesToRead, currentFilePosition - bytesToRead);
            const chunk =  buffer.toString('utf-8', 0, bytesToRead);
            
           // count the number of lines 
            totalLines += (chunk.match(/\n/g) || []).length;
            
            data =  chunk + data;
            currentFilePosition -= bytesToRead;   

        }

        if(data.endsWith('\n')) {
            return data.split('\n').slice(-(N + 1)).join('\n');
            
        } 
    
        return data.split('\n').slice(-(N)).join('\n');

    } catch(error) {
        console.error(`Error in retriveing last ${N}  lines:`, error);
        return [];

    } finally {
        if(fileHandler) await fileHandler.close();
    }

}

export const getLogFilePath = () => {
    return  logFilePath;
}

export const rotateLogFile = async () => {
    try {
        const fileStats = await fs.promises.stat(logFilePath);
        if(fileStats.size >= MAX_LOG_SIZE) {
            const oldFilePath = path.join(__dirname, `app_${Date.now()}.log`);
            await fs.promises.rename(logFilePath, oldFilePath);
            await fs.promises.writeFile(logFilePath, '');
        }

    } catch(error) {
        console.log('Error in rotating log file:', error);
        return;

    }
}
