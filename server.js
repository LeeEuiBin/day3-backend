import express from "express";
import cors from "cors";
import pool from "./db.js";

const app = express();

// Vercel 프론트엔드와 연결하기 위한 CORS 설정
app.use(cors());
app.use(express.json());

// 헬스체크 (Render 서버 정상 작동 확인용)
app.get("/", (req, res) => {
  res.send("Guestbook API is running!");
});

// 1. 게시글 목록 조회 (검색 및 정렬)
app.get("/messages", async (req, res) => {
  try {
    const { search, sort = "created_at", order = "DESC" } = req.query;

    const allowedSortFields = {
      date: "created_at",
      created_at: "created_at",
      title: "title",
      name: "name",
    };
    const sortColumn = allowedSortFields[sort] || "created_at";
    const sortOrder = order.toUpperCase() === "ASC" ? "ASC" : "DESC";

    let queryText = "SELECT * FROM messages";
    const queryParams = [];

    if (search) {
      queryText += " WHERE title ILIKE $1";
      queryParams.push(`%${search}%`);
    }

    queryText += ` ORDER BY ${sortColumn} ${sortOrder}`;

    const result = await pool.query(queryText, queryParams);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "서버 에러가 발생했습니다." });
  }
});

// 2. 게시글 상세 보기 (댓글 포함)
app.get("/messages/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    const messageResult = await pool.query(
      "SELECT * FROM messages WHERE id = $1",
      [id]
    );

    if (messageResult.rows.length === 0) {
      return res.status(404).json({ error: "게시글을 찾을 수 없습니다." });
    }

    const commentsResult = await pool.query(
      "SELECT * FROM comments WHERE message_id = $1 ORDER BY created_at ASC",
      [id]
    );

    res.json({
      ...messageResult.rows[0],
      comments: commentsResult.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "서버 에러가 발생했습니다." });
  }
});

// 3. 게시글 작성
app.post("/messages", async (req, res) => {
  try {
    const { title, name, content } = req.body;

    if (!title || !name || !content) {
      return res.status(400).json({ error: "제목, 이름, 내용을 모두 입력하세요." });
    }

    const result = await pool.query(
      "INSERT INTO messages (title, name, content) VALUES ($1, $2, $3) RETURNING *",
      [title, name, content]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "서버 에러가 발생했습니다." });
  }
});

// 4. 댓글 작성
app.post("/messages/:id/comments", async (req, res) => {
  try {
    const messageId = Number(req.params.id);
    const { name, content } = req.body;

    if (!name || !content) {
      return res.status(400).json({ error: "이름과 내용을 입력해 주세요." });
    }

    const result = await pool.query(
      "INSERT INTO comments (message_id, name, content) VALUES ($1, $2, $3) RETURNING *",
      [messageId, name, content]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "서버 에러가 발생했습니다." });
  }
});

// Render는 process.env.PORT 주입받아 바인딩합니다.
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});