"""
Kalimera - App para aprender griego
Backend Flask: sirve la interfaz y expone los datos de lecciones/vocabulario.
El progreso del usuario NO se guarda aquí: se guarda directamente en
Firebase Firestore desde el navegador (ver static/js/firebase-config.js).
"""
import json
from pathlib import Path
from flask import Flask, render_template, jsonify

app = Flask(__name__)

DATA_DIR = Path(__file__).parent / "data"


def load_json(name):
    with open(DATA_DIR / name, encoding="utf-8") as f:
        return json.load(f)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/lessons")
def api_lessons():
    return jsonify(load_json("lessons.json"))


@app.route("/api/lessons/<lesson_id>")
def api_lesson_detail(lesson_id):
    lessons = load_json("lessons.json")
    lesson = next((l for l in lessons["lessons"] if l["id"] == lesson_id), None)
    if lesson is None:
        return jsonify({"error": "not_found"}), 404
    return jsonify(lesson)


@app.route("/api/vocabulary")
def api_vocabulary():
    return jsonify(load_json("vocabulary.json"))


@app.route("/api/travel")
def api_travel():
    return jsonify(load_json("travel.json"))


@app.route("/api/exercises/<lesson_id>")
def api_exercises(lesson_id):
    exercises = load_json("exercises.json")
    lesson_exercises = exercises.get(lesson_id, [])
    return jsonify(lesson_exercises)


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
