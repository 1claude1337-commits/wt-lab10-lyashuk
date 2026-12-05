const express = require("express");
const pool = require("./db");

const app = express();
const port = process.env.PORT || 3000;

// 1. JSON middleware (размещаем до маршрутов, читающих req.body)
app.use(express.json());

// 2. Базовые и служебные маршруты
app.get("/", (req, res) => {
  res.send("Express работает!");
});

app.get("/api/info", (req, res) => {
  res.json({
    application: "Web Technologies",
    technology: "Node.js + Express",
    database: "PostgreSQL"
  });
});

app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка подключения к базе данных"
    });
  }
});

// 3. Поиск игроков по никнейму (ставим ДО /api/players/:id, чтобы "search" не воспринялся как :id)
app.get("/api/players/search", async (req, res) => {
  try {
    const nickname = req.query.nickname || "";
    const result = await pool.query(
      `SELECT "Id", "Nickname", "Role", "Rating", "IsActive"
       FROM "Players"
       WHERE "Nickname" ILIKE $1
       ORDER BY "Id"`,
      [`%${nickname}%`]
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка поиска игроков"
    });
  }
});

// 4. Получить всех игроков
app.get("/api/players", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT "Id", "Nickname", "Role", "Rating", "IsActive"
       FROM "Players"
       ORDER BY "Id"`
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка получения игроков"
    });
  }
});

// 5. Получить игрока по ID
app.get("/api/players/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `SELECT "Id", "Nickname", "Role", "Rating", "IsActive"
       FROM "Players"
       WHERE "Id" = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Игрок не найден"
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка получения игрока"
    });
  }
});

// 6. Создать игрока (с валидацией входных данных -> 400)
app.post("/api/players", async (req, res) => {
  try {
    const { nickname, role, rating, isActive } = req.body;

    if (
      !nickname ||
      !role ||
      rating === undefined ||
      isActive === undefined
    ) {
      return res.status(400).json({
        error: "Некорректные данные игрока"
      });
    }

    const result = await pool.query(
      `INSERT INTO "Players" ("Nickname", "Role", "Rating", "IsActive")
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [nickname, role, rating, isActive]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка создания игрока"
    });
  }
});

// 7. Обновить игрока
app.put("/api/players/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { nickname, role, rating, isActive } = req.body;

    const result = await pool.query(
      `UPDATE "Players"
       SET "Nickname" = $1,
           "Role" = $2,
           "Rating" = $3,
           "IsActive" = $4
       WHERE "Id" = $5
       RETURNING *`,
      [nickname, role, rating, isActive, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Игрок не найден"
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка изменения игрока"
    });
  }
});

// 8. Удалить игрока
app.delete("/api/players/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `DELETE FROM "Players"
       WHERE "Id" = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Игрок не найден"
      });
    }

    res.json({
      message: "Игрок удалён",
      player: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Ошибка удаления игрока"
    });
  }
});

// 9. Обработчик неизвестных маршрутов (всегда в самом конце)
app.use((req, res) => {
  res.status(404).json({
    error: "Маршрут не найден"
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Server started on port ${port}`);
});