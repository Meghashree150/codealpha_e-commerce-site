const { createApp } = require('./app');
const port = Number(process.env.PORT || 3000);
const server = createApp().listen(port, process.env.HOST || '0.0.0.0', () => console.log('Northline Market listening on port ' + port));
for (const signal of ['SIGTERM','SIGINT']) process.on(signal, () => server.close(() => process.exit(0)));
