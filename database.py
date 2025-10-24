import sqlite3

def init_db():
    conn = sqlite3.connect('quests.db')
    cur = conn.cursor()
    cur.execute("""
    CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY,
        free_quests INTEGER DEFAULT 2,
        paid_quests INTEGER DEFAULT 0,
        quest_history TEXT DEFAULT '[]'
    )
    """)
    conn.commit()
    conn.close()

def add_user(user_id):
    conn = sqlite3.connect('quests.db')
    cur = conn.cursor()
    cur.execute("INSERT OR IGNORE INTO users (user_id) VALUES (?)", (user_id,))
    conn.commit()
    conn.close()

def get_user_quests(user_id):
    conn = sqlite3.connect('quests.db')
    cur = conn.cursor()
    cur.execute("SELECT free_quests, paid_quests FROM users WHERE user_id = ?", (user_id,))
    result = cur.fetchone()
    conn.close()
    return result if result else (0, 0)

def use_quest(user_id):
    conn = sqlite3.connect('quests.db')
    cur = conn.cursor()
    free_quests, paid_quests = get_user_quests(user_id)
    if free_quests > 0:
        cur.execute("UPDATE users SET free_quests = free_quests - 1 WHERE user_id = ?", (user_id,))
    elif paid_quests > 0:
        cur.execute("UPDATE users SET paid_quests = paid_quests - 1 WHERE user_id = ?", (user_id,))
    else:
        conn.close()
        return False
    conn.commit()
    conn.close()
    return True

def add_paid_quests(user_id, amount):
    conn = sqlite3.connect('quests.db')
    cur = conn.cursor()
    cur.execute("UPDATE users SET paid_quests = paid_quests + ? WHERE user_id = ?", (amount, user_id))
    conn.commit()
    conn.close()

def get_quest_history(user_id):
    conn = sqlite3.connect('quests.db')
    cur = conn.cursor()
    cur.execute("SELECT quest_history FROM users WHERE user_id = ?", (user_id,))
    result = cur.fetchone()
    conn.close()
    return result[0] if result else '[]'

def update_quest_history(user_id, history):
    conn = sqlite3.connect('quests.db')
    cur = conn.cursor()
    cur.execute("UPDATE users SET quest_history = ? WHERE user_id = ?", (history, user_id))
    conn.commit()
    conn.close()

def reset_quest_history(user_id):
    update_quest_history(user_id, '[]')

if __name__ == '__main__':
    init_db()
