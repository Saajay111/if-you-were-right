// Vercel runs this file. It hands every request to the same server that "npm start" uses.
import { server } from '../server/index.js';

export default (req, res) => { server.emit('request', req, res); };
