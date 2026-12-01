import net from "node:net";

const port = Number(process.argv[2] || 8981);

const server = net.createServer((client) => {
  const upstream = net.connect({ host: "::1", port }, () => {
    client.pipe(upstream);
    upstream.pipe(client);
  });
  upstream.on("error", () => client.destroy());
  client.on("error", () => upstream.destroy());
});

server.on("error", (err) => {
  console.error("proxy error:", err.message);
  process.exit(1);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`proxy 127.0.0.1:${port} -> [::1]:${port}`);
});
