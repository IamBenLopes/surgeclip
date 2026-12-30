// Pages maps this static filename to its own public URL.
import {onRequest as serveArchive} from './surgeclip-download.js';
export function onRequest(context) { return serveArchive(context); }
