tasks = JSON.parse(localStorage.getItem("tasks")) || []


let columns = [...document.querySelectorAll(".kanban-column")]


let columnMap = {}


let counter = tasks.length > 0 ? Math.max(...tasks.map(task => task.id)) + 1 : 1



let input = document.getElementById("task-input")
let statusSelect = document.getElementById("status-select")
let addTaskBtn = document.getElementById("add-task-btn")
let kanbanBoard = document.getElementById("kanban-board")

let draggedTaskId = null;


function setTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks))
}

// make that when i press enter key the input value is added as a task in the selected column
input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        addTaskBtn.click();
    }
})


columns.forEach(column => {
    columnMap[column.dataset.status] = column;
    column.addEventListener("dragover", (e) => {
        e.preventDefault();
        let column = e.currentTarget;
        // get the dragged element
        const draggedElement = document.querySelector(`.card[data-id="${draggedTaskId}"]`);
        let cards = column.querySelectorAll(".card");
        let afterElement = null;
        for (let card of cards) {
            const rect = card.getBoundingClientRect();
            let mid = rect.top + rect.height / 2;
            const offset = e.clientY - mid;
            if (offset < 0) {
                // choose card closest to 0
                if (afterElement === null || Math.abs(offset) < Math.abs(e.clientY - (afterElement.getBoundingClientRect().top + afterElement.getBoundingClientRect().height / 2))) {
                    afterElement = card;
                }
                break;
            }
        }
        if (afterElement) {
            column.querySelector('.task-container').insertBefore(draggedElement, afterElement);
        } else {
            column.querySelector('.task-container').appendChild(draggedElement);
        }
    })
    column.addEventListener("drop", (e) => {
        let column = e.currentTarget;
        let status = column.dataset.status;
        let task = tasks.find(task => task.id === draggedTaskId);
        
        if (task) {
            // Update task status if it changed
            task.status = status;

            // Recalculate order for ALL columns to ensure remaining tasks are renumbered
            columns.forEach(col => {
                const colStatus = col.dataset.status;
                const taskContainer = col.querySelector('.task-container');
                const cards = [...taskContainer.querySelectorAll('.card')];
                cards.forEach((card, index) => {
                    const taskId = Number(card.dataset.id);
                    const taskToUpdate = tasks.find(t => t.id === taskId);
                    if (taskToUpdate) {
                        taskToUpdate.order = index + 1; // order starts from 1
                    }
                })
            })
            
            render();
            setTasks();
        }
    })
})


function taskHandler(e) {
    if (e.target.classList.contains('delete-btn')) {
        const card = e.target.closest('.card')
        const cardId = card.dataset.id
        tasks = tasks.filter(task => task.id !== Number(cardId))
        setTasks()
        render()
    } else if (e.target.classList.contains('task-text')) {

        if (document.querySelector('.edit-input')) {
            return
        }

        const textEl = e.target
        const card = textEl.closest('.card')
        const cardId = card.dataset.id
        const task = tasks.find(task => task.id === Number(cardId))

        const input = document.createElement('input')
        input.type = 'text'
        input.value = task.text
        input.classList.add('edit-input')

        textEl.replaceWith(input)
        input.focus()

        input.addEventListener('blur', () => {
            task.text = input.value
            if (task.text.trim() !== "") {
                setTasks()
                render()
            } else {
                // revert back changes and keep the old text if the input is empty
                input.replaceWith(textEl)
            }
        })

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                input.blur()
            }
        })
    }
}


kanbanBoard.addEventListener("click", (e) => {
    taskHandler(e)
})





addTaskBtn.addEventListener("click", () => {
    const taskText = input.value.trim();
    const taskStatus = statusSelect.value;

    if (!taskText) {
        return;
    }

    // Get all tasks in the selected column
    const tasksInColumn = tasks.filter(task => task.status === taskStatus);

    // Calculate the correct order for the new task
    const maxOrder = tasksInColumn.length > 0
        ? Math.max(...tasksInColumn.map(task => task.order)) + 1
        : 1;

    const newTask = {
        id: counter,
        text: taskText,
        status: taskStatus,
        order: maxOrder
    };

    counter++;
    tasks.push(newTask);
    input.value = "";

    render();
    setTasks();
})



function handler(id) {
    draggedTaskId = id;
}



function render() {

    // clear the task containers before rendering to avoid duplicates
    columns.forEach(column => {
        column.querySelector(".task-container").innerHTML = "";
    })

    columns.forEach(column => {

        const status = column.dataset.status
        let filteredTasks = tasks.filter(task => task.status === status)

        filteredTasks.sort((a, b) => a.order - b.order)

        filteredTasks.forEach(task => {
            const taskElement = document.createElement("div");
            const deleteBtn = document.createElement("button");
            const taskText = document.createElement("span");

            deleteBtn.classList.add("delete-btn");
            deleteBtn.setAttribute("data-id", task.id)
            deleteBtn.textContent = 'X';

            taskText.textContent = task.text;
            taskText.classList.add("task-text");

            taskElement.appendChild(taskText);
            taskElement.classList.add("card");
            taskElement.classList.add("drag");
            taskElement.setAttribute("data-id", task.id)
            taskElement.setAttribute("draggable", "true");
            taskElement.addEventListener("dragstart", () => handler(task.id));
            taskElement.appendChild(deleteBtn)

            columnMap[task.status].querySelector(".task-container").appendChild(taskElement);
        })


    })


}



render()