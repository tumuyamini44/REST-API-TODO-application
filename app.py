from flask import Flask, render_template, request, jsonify
import sqlite3
from datetime import datetime

app = Flask(__name__)

DATABASE = "tasks.db"


def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def create_database():
    conn = get_db_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            completed INTEGER DEFAULT 0,
            created_at TEXT
        )
    """)

    conn.commit()
    conn.close()


@app.route("/")
def home():
    return render_template("index.html")


# GET: Fetch all tasks
@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    conn = get_db_connection()
    tasks = conn.execute(
        "SELECT * FROM tasks ORDER BY id DESC"
    ).fetchall()
    conn.close()

    return jsonify([dict(task) for task in tasks])


# POST: Add a new task
@app.route("/api/tasks", methods=["POST"])
def add_task():
    data = request.get_json(silent=True) or {}
    title = data.get("title", "").strip()

    if not title:
        return jsonify({"error": "Task title is required"}), 400

    conn = get_db_connection()
    cursor = conn.execute(
        "INSERT INTO tasks (title, completed, created_at) VALUES (?, 0, ?)",
        (title, datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    )

    conn.commit()
    task_id = cursor.lastrowid
    conn.close()

    return jsonify({
        "message": "Task added successfully",
        "id": task_id
    }), 201


# PUT: Update a task
@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json(silent=True) or {}

    conn = get_db_connection()
    task = conn.execute(
        "SELECT * FROM tasks WHERE id = ?", (task_id,)
    ).fetchone()

    if task is None:
        conn.close()
        return jsonify({"error": "Task not found"}), 404

    title = data.get("title", task["title"])
    completed = data.get("completed", task["completed"])

    if not isinstance(title, str) or not title.strip():
        conn.close()
        return jsonify({"error": "Valid task title is required"}), 400

    if completed not in (0, 1, False, True):
        conn.close()
        return jsonify({"error": "Invalid completed value"}), 400

    conn.execute(
        "UPDATE tasks SET title = ?, completed = ? WHERE id = ?",
        (title.strip(), int(completed), task_id)
    )

    conn.commit()
    conn.close()

    return jsonify({"message": "Task updated successfully"})


# DELETE: Delete a task
@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    conn = get_db_connection()

    cursor = conn.execute(
        "DELETE FROM tasks WHERE id = ?", (task_id,)
    )

    conn.commit()
    conn.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Task not found"}), 404

    return jsonify({"message": "Task deleted successfully"})


if __name__ == "__main__":
    create_database()
    app.run(debug=True)