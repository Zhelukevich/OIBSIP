import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:net";
import test from "node:test";
import { sendEmail } from "../../dist/services/email.js";

test(
  "SMTP transport delivers a message to an isolated local receiver",
  { timeout: 5000 },
  async (t) => {
    const sockets = new Set();
    const messages = [];
    const server = createServer((socket) => {
      sockets.add(socket);
      socket.on("close", () => sockets.delete(socket));
      socket.setEncoding("utf8");
      socket.write("220 smtp.test ESMTP\r\n");
      let buffer = "";
      let message = null;
      socket.on("data", (data) => {
        buffer += data;
        let end;
        while ((end = buffer.indexOf("\r\n")) !== -1) {
          const line = buffer.slice(0, end);
          buffer = buffer.slice(end + 2);
          if (message !== null) {
            if (line === ".") {
              messages.push(message.join("\r\n"));
              message = null;
              socket.write("250 accepted\r\n");
            } else message.push(line);
          } else if (line === "DATA") {
            message = [];
            socket.write("354 send message\r\n");
          } else if (line === "QUIT") socket.end("221 goodbye\r\n");
          else socket.write("250 smtp.test\r\n");
        }
      });
    });
    t.after(async () => {
      for (const socket of sockets) socket.destroy();
      await new Promise((resolve) => server.close(resolve));
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    for (const [key, value] of Object.entries({
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: String(server.address().port),
      SMTP_USER: "",
      SMTP_PASSWORD: "",
      EMAIL_FROM: "sender@example.test",
    })) {
      const previous = process.env[key];
      process.env[key] = value;
      t.after(() => {
        if (previous === undefined) delete process.env[key];
        else process.env[key] = previous;
      });
    }
    await sendEmail({
      to: "receiver@example.test",
      subject: "SMTP smoke",
      text: "Local delivery verified",
    });
    assert.equal(messages.length, 1);
    assert.match(messages[0], /Subject: SMTP smoke/);
    assert.match(messages[0], /Local delivery verified/);
  },
);
