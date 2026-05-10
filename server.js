const http = require("http");
const { parse } = require("url");

const PORT = 3000;

// In-memory storage
let tasks = [];
let currentId = 1;

// Helper function to send JSON responses
function sendResponse(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
  });

  res.end(JSON.stringify(data));
}

// Helper function to parse request body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", chunk => {
      body += chunk.toString();
    });

    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "{}");
        resolve(parsed);
      } catch (error) {
        reject(error);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = parse(req.url, true);
  const path = parsedUrl.pathname;
  const method = req.method;

  // GET /tasks
  if (method === "GET" && path === "/tasks") {
    return sendResponse(res, 200, tasks);
  }

  // GET /tasks/:id
  if (method === "GET" && path.startsWith("/tasks/")) {
    const id = parseInt(path.split("/")[2]);

    const task = tasks.find(t => t.id === id);

    if (!task) {
      return sendResponse(res, 404, {
        message: "Task not found",
      });
    }

    return sendResponse(res, 200, task);
  }

  // POST /tasks
  if (method === "POST" && path === "/tasks") {
    try {
      const body = await parseBody(req);

      if (!body.title || typeof body.title !== "string") {
        return sendResponse(res, 400, {
          message: "Title is required",
        });
      }

      const newTask = {
        id: currentId++,
        title: body.title,
        completed: body.completed || false,
      };

      tasks.push(newTask);

      return sendResponse(res, 201, newTask);
    } catch (error) {
      return sendResponse(res, 400, {
        message: "Invalid JSON",
      });
    }
  }

  // PUT /tasks/:id
  if (method === "PUT" && path.startsWith("/tasks/")) {
    try {
      const id = parseInt(path.split("/")[2]);
      const task = tasks.find(t => t.id === id);

      if (!task) {
        return sendResponse(res, 404, {
          message: "Task not found",
        });
      }

      const body = await parseBody(req);

      if (body.title !== undefined) {
        task.title = body.title;
      }

      if (body.completed !== undefined) {
        task.completed = body.completed;
      }

      return sendResponse(res, 200, task);
    } catch (error) {
      return sendResponse(res, 400, {
        message: "Invalid JSON",
      });
    }
  }

  // DELETE /tasks/:id
  if (method === "DELETE" && path.startsWith("/tasks/")) {
    const id = parseInt(path.split("/")[2]);

    const taskIndex = tasks.findIndex(t => t.id === id);

    if (taskIndex === -1) {
      return sendResponse(res, 404, {
        message: "Task not found",
      });
    }

    tasks.splice(taskIndex, 1);

    return sendResponse(res, 200, {
      message: "Task deleted successfully",
    });
  }

  // Route not found
  sendResponse(res, 404, {
    message: "Route not found",
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});