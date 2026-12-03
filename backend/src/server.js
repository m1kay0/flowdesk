import {createApp} from './app.js';
const port = Number(process.env.PORT || 3001);
createApp({development:process.env.NODE_ENV === 'development'}).listen(port, () => {
  console.log(`FlowDesk prototype API listening on http://localhost:${port}`);
});
