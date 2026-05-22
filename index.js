const sqlite3 = require('sqlite3').verbose();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors'); 
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json()); // essential for parsing JSON request bodies
app.use(express.static(path.join(__dirname, "public")));

const PORT = 3000;

// connecting to the SQLite database (it will create file if it doesn't exist)
const db = new sqlite3.Database('./student.db', (err) => {
    if (err) {
        console.error("Error connecting to database:", err.message);
        return; //stop of database connection fails
    }
    console.log("Connected to the students database.");

    // Create the students table if it doesn't exist
    // Added UNIQUE constraint to S_EMAIL for better data integrity
    db.run(`
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            S_NAME TEXT NOT NULL,
            S_SURNAME TEXT NOT NULL,
            S_EMAIL TEXT UNIQUE NOT NULL
        )
    `, (createErr) => {
        if (createErr) {
            console.error("Error creating students table:", createErr.message);
        } else {
            console.log("Students table checked/created.");
            // Option: insert some initial data if the table is empty for easy testing
            db.get("SELECT COUNT(*) as count FROM students", (countErr, result) => {
                if (countErr) {
                    console.error("Error checking students count:", countErr.message);
                    return;
                }
                if (result.count === 0) {
                    db.run(`INSERT INTO students (S_NAME, S_SURNAME, S_EMAIL) VALUES (?, ?, ?)`,
                        ["John", "Doe", "john.doe@example.com"], (insertErr) => {
                            if (insertErr) console.error("Error inserting sample data 2:", insertErr.message);
                            else console.log("Sample data 2 inserted.");
                        });
                        db.run(`INSERT INTO students (S_NAME, S_SURNAME, S_EMAIL) VALUES (?, ?, ?)`,
                        ['Jane', 'Smith', 'jane.smith@example.com'], (insertErr) => {
                            if (insertErr) console.error("Error inserting sample data 2:", insertErr.message);
                            else console.log("Sample data 2 inserted.");
                            });
                }
            });
        }
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

//create - add student
app.post('/students', (req, res) => {
    // console.log("Received POST request to /students. req.body); // uncoment for debugging req.body

    const { S_NAME, S_SURNAME, S_EMAIL } = req.body;

    // CREATE - add student
    if (!S_NAME || !S_SURNAME || !S_EMAIL) {
        return res.status(400).json({
            error: "Bad Request",
            message: "all fields (S_NAME, S_SURNAME, and S_EMAIL) are required."
        });
    }

    const query = `INSERT INTO students (S_NAME, S_SURNAME, S_EMAIL) VALUES (?, ?, ?)`;
    db.run(query, [S_NAME, S_SURNAME, S_EMAIL], function(err) {
        if (err) {
            console.error("Error adding student:", err.message);
            // Check for UNIQUE constraint violation (e.g., if S_Email is not unique)
            if (err.message.includes("SQLITE_CONSTRAINT")) {
                return res.status(500).json({
                    error: "Internal Server Error",
                    message: "An entry with this Email already exists. Please use a unique email."
                });
            }
            return res.status(500).json({ error: "failed to add student", message: err.message }); // send JSON error
        }
        // send a 201 Created status and JSON response
        res.status(201).json({
            message: "Student added successfully!",
            id: this.lastID, // SQLITE provides the ID of the last inserted row
            student: { S_NAME, S_SURNAME, S_EMAIL }
        });
    });
});

//read - get all students
app.get('/students', (req, res) => {
    const query = `SELECT * FROM students`;
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error("Error fetching students:", err.message);
            return res.status(500).json({ error: "Failed to fetch students", message: err.message }); // send JSON error response
        }
        res.json(rows); // always sends JSON
    });
});

//update - update student by ID
app.put('/students/:id', (req, res) => {
    const { id } = req.params;
    //console.log(`Received PUT request for ID ${id}:`, req.body); // uncomment for debugging req.body

    const { S_NAME, S_SURNAME, S_EMAIL } = req.body;

    // Sever-side validation for update
    if (!S_NAME || !S_SURNAME || !S_EMAIL) {
        return res.status(400).json({
            error: "Bad Request",
            message: "All fields (S_NAME, S_SURNAME, and S_EMAIL) are required for updating."
        });
    }

    const query = `UPDATE students SET S_NAME = ?, S_SURNAME = ?, S_EMAIL = ? WHERE id = ?`;
    db.run(query, [S_NAME, S_SURNAME, S_EMAIL, id], function(err) {
        if (err) {
            console.error("Error updating student :", err.message);
            if (err.message.includes("SQLITE_CONSTRAINT")) {
                return res.status(500).json({
                    error: " Constraint Violation ",
                    message: "An entry with this Email already exists. Please use a unique email."
                });
            }
            return res.status(500).json({ error: "Failed to update student", message: err.message });
        }
        if (this.changes === 0) { // Check if any row were affected (0 means id not found)
            return res.status(404).json({  message: `Student with ID ${id} Not found.` });
        }
        res.json({ message: "Student updated successfully!" }); // send JSON success 
    });
});

//delete - delete student by ID
app.delete('/students/:id', (req, res) => {
    const { id } = req.params;
    const query = `DELETE FROM students WHERE id = ?`;
    db.run(query, [id], function(err) {
        if (err) {
            console.error("Error deleting student:", err.message);
            return res.status(500).json({ error: "Failed to delete student", message: err.message });
        }
        if (this.changes === 0) { // Check if any row were affected (0 means id not found)
            return res.status(404).json({ message: `Student with ID ${id} Not found.` });
        }
        res.json({ message: "Student deleted successfully!" }); // send JSON success 
    });
});
