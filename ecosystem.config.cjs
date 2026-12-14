const path = require("path");

module.exports = {
  apps: [
    {
      name: "luma-api",
      cwd: path.join(__dirname, "apps/api"),
      script: "dist/main.js",
      env: {
        NODE_ENV: "production",
        PORT: "3001",
      },
      max_memory_restart: "512M",
    },
    {
      name: "luma-worker",
      cwd: path.join(__dirname, "apps/api"),
      script: "dist/worker.js",
      env: {
        NODE_ENV: "production",
      },
      max_memory_restart: "512M",
    },
    {
      name: "luma-web",
      cwd: path.join(__dirname, "apps/web"),
      script: "node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3000",
      env: {
        NODE_ENV: "production",
        HOSTNAME: "127.0.0.1",
        PORT: "3000",
      },
      max_memory_restart: "512M",
    },
  ],
};
