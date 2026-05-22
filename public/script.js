const API_URL='http://localhost:3000/students';

document.addEventListener("DOMContentLoaded", () => {
    loadStudents();
});

document.getElementById("student-form").addEventListener("submit", async (e) => {
    e.preventDefault();

    //use.trim() to remove any leading or trailing whitespace 
    const S_NAME = document.getElementById("firstname").value.trim();
    const S_SURNAME = document.getElementById("lastname").value.trim();
    const S_EMAIL = document.getElementById("email").value.trim();

    // basic clients-side validation for form submission
    if (!S_NAME || !S_SURNAME || !S_EMAIL) {
        alert("Please fill in all student details (Name, Surname, Email).");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ S_NAME, S_SURNAME, S_EMAIL })
        });

        // Always attempt to parse the response as JSON, even if the status code indicates an error.
        // The server is now guartaneed to send a JSON response with an error and success messages.
        const data = await response.json();

        if (!response.ok) { //Check if the HTTP status code is not in the 200-299 range, indicating an error response.
            console.error("Error adding student (backend response):", data);
            alert(`Error adding student: ${data.message || data.error || "Unknown error"}`);
            return; // stop execution if there was a sever-side error
        }
        
        console.log("Student added successfully:", data);
        alert(data.message); // Display the success message from the server
        e.target.reset(); // Clear the form fields
        loadStudents(); // Refresh the student list to include the new entry
    } catch (error) {
        // this catch block will handle network errors or issues with parsing the response as JSON.
        console.error("Error adding student (network or JSON parsing error):", error);
        alert("A network error occurred or the server response was invalid. Please check your browser console for details.");
    }
});

async function loadStudents() {
    try {
        const response = await fetch(API_URL);
        
        if (!response.ok) { // Check if the HTTP status code is not in the 200-299 range
            const errorData = await response.json(); // attempt to parse the error as JSON
            console.error("Error fetching students (backend response):", errorData);
            alert("Error loading students: " + (errorData.message || errorData.error || "Unknown error"));
            return; // stop execution if there was a sever-side error
        }

        const students = await response.json(); // Pares the succesful JSOM reponse

        const tbody = document.querySelector('#student-table-body');
        tbody.innerHTML = ""; // Clear existing table rows
        
        if (students.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3">No students found.</td></tr>';
            return;
        }

        students.forEach(student => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${student.ID}</td>
                <td><input type="text" value="${student.S_NAME}"></td>
                <td><input type="text" value="${student.S_SURNAME}"></td>
                <td><input type="email" value="${student.S_EMAIL}"></td>
                <td>
                    <button class="update" onclick="updateStudent(${student.ID}, this)">Update</button>
                    <button class="delete" onclick="deleteStudent(${student.ID}, this)">Delete</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        // this catch block handles network errors or issuse with parsing JSON
        console.error("Error loading students (network or JSON parsing error):", error);
        alert("A network error occurred or the server response was invalid. Please check your browser console for details.");
    }
}

async function updateStudent(id, button) {
    const row = button.closest('tr');
    const S_NAME = row.children[1].children[0].value.trim();
    const S_SURNAME = row.children[2].children[0].value.trim();
    const S_EMAIL = row.children[3].children[0].value.trim();

    // No need to check for changes - proceed with update

    // client-side vallidation for uodate feilds
    if (!S_NAME || !S_SURNAME || !S_EMAIL) {
        alert("all fields (Name, Surname, Email) are required for updating.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ S_NAME, S_SURNAME, S_EMAIL })
        });

        const result = await response.json();

        if (!response.ok) { // Check if the HTTP status code is not in the 200-299 range
            console.error(`Error updating student ID ${id} (backend response):`, result);
            alert(`Error updating student: ${result.message || result.error || 'Unknown error'}`);
            return; 
        }

        console.log("Student updated:", result);
        alert(result.message);
        loadStudents(); // Refresh the student list to reflect the updated entry
    } catch (error) {
        console.error(`Error updating student ID ${id} (network or JSON parsing error):`, error);
        alert("A network error occurred or the server response was invalid. Please check your browser console for details.");
    }
}

async function deleteStudent(id) {
    if (!confirm(`Are you sure you want to delete student with ID ${id}? This action cannot be undone.`)) {
        return; // User cancelled the deletion
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (!response.ok) { // Check if the HTTP status code is not in the 200-299 range
            console.error(`Error deleting student ID ${id} (backend response):`, result);
            alert(`Error deleting student: ${result.message || result.error || 'Unknown error'}`);
            return;
        }

        console.log("Student deleted:", result);
        alert(result.message);
        loadStudents(); // Reload table to remove the deleted entry
    } catch (error) {
        console.error(`Error deleting student ID ${id} (network or JSON parsing error):`, error);
        alert("A network error occurred or the server response was invalid. Please check your browser console for details.");
    }
}
