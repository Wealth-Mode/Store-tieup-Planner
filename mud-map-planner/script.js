document.addEventListener('DOMContentLoaded', () => {
    const itemsContainer = document.getElementById('itemsContainer');
    const completedItemsContainer = document.getElementById('completedItemsContainer');
    const saveBtn = document.getElementById('saveBtn');
    const clearBtn = document.getElementById('clearBtn');
    const STORAGE_KEY = 'mudMapPlannerData';
    const COMPLETED_ITEMS_KEY = 'completedItems';
    
    // Generate items 1-78
    function generateItems() {
        itemsContainer.innerHTML = '';
        
        for (let i = 1; i <= 78; i++) {
            const item = document.createElement('div');
            item.className = 'item';
            item.style.animationDelay = `${i * 0.02}s`;
            
            item.innerHTML = `
                <div class="item-number">
                    <input type="checkbox" class="item-complete-checkbox" id="complete-${i}">
                    <label for="complete-${i}">${i}.</label>
                </div>
                <input type="text" class="item-input" id="item-${i}" placeholder="Enter details for item ${i}" data-item="${i}">
                <div class="date-container">
                    <div class="date-label">End Date</div>
                    <input type="date" class="item-date" id="date-${i}" data-item="${i}">
                </div>
            `;
            
            itemsContainer.appendChild(item);
            
            // Add event listener to the checkbox
            const checkbox = item.querySelector('.item-complete-checkbox');
            checkbox.addEventListener('change', function() {
                if (this.checked) {
                    const textInput = document.getElementById(`item-${i}`);
                    const dateInput = document.getElementById(`date-${i}`);
                    
                    if (textInput.value) {
                        addToCompletedItems(i, textInput.value, dateInput.value || new Date().toISOString().split('T')[0]);
                        // Uncheck the box after adding to completed items
                        this.checked = false;
                    } else {
                        // If no text, don't allow checking
                        this.checked = false;
                    }
                }
            });
        }
        
        // Load saved data if exists
        loadSavedData();
        
        // Add event listeners to inputs
        addInputEventListeners();
        
        // Load any previously completed items
        loadCompletedItems();
    }
    
    // Add item to completed items section
    function addToCompletedItems(itemNumber, itemText, endDate) {
        // Don't add if no text is provided
        if (!itemText.trim()) return;
        
        // Remove empty state if it exists
        const emptyState = document.querySelector('.empty-state');
        if (emptyState) emptyState.remove();
        
        const completedItem = document.createElement('div');
        completedItem.className = 'completed-item';
        // Add timestamp to make each entry unique
        completedItem.dataset.item = `${itemNumber}-${Date.now()}`;
        
        const formattedDate = new Date(endDate).toLocaleDateString('en-AU', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
        
        completedItem.innerHTML = `
            <input type="checkbox" class="completed-item-checkbox">
            <div class="completed-item-details">
                <div class="completed-item-number">Item ${itemNumber}</div>
                <div class="completed-item-text">${itemText}</div>
                <div class="completed-item-date">
                    <i class="far fa-calendar-alt"></i>
                    <span>${formattedDate}</span>
                </div>
            </div>
        `;
        
        // Clear the original item's input and date
        const originalInput = document.getElementById(`item-${itemNumber}`);
        const originalDate = document.getElementById(`date-${itemNumber}`);
        
        if (originalInput && originalDate) {
            originalInput.value = '';
            originalDate.value = '';
            saveData(); // Save the cleared state
        }
        
        // Add event listener to checkbox
        const checkbox = completedItem.querySelector('.completed-item-checkbox');
        checkbox.addEventListener('change', function() {
            if (this.checked) {
                completedItem.classList.add('item-removing');
                setTimeout(() => {
                    completedItem.remove();
                    // Only remove from storage, don't need to track by ID anymore
                    saveCompletedItems();
                    updateCompletedCount();
                    
                    // Show empty state if no items left
                    if (document.querySelectorAll('.completed-item:not(.item-removing)').length === 0) {
                        showEmptyState();
                    }
                }, 300);
            }
        });
        
        completedItemsContainer.prepend(completedItem);
        saveCompletedItems();
        updateCompletedCount();
    }
    
    // Show empty state when no completed items
    function showEmptyState() {
        if (!document.querySelector('.empty-state')) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            emptyState.innerHTML = `
                <i class="fas fa-inbox fa-2x" style="opacity: 0.5; margin-bottom: 0.5rem;"></i>
                <p>No items marked for removal yet</p>
            `;
            completedItemsContainer.appendChild(emptyState);
        }
    }
    
    // Update the completed items counter
    function updateCompletedCount() {
        const count = document.querySelectorAll('.completed-item:not(.item-removing)').length;
        const counter = document.getElementById('completedCount');
        counter.textContent = `${count} item${count !== 1 ? 's' : ''}`;
    }
    
    // Save completed items to storage
    function saveCompletedItems() {
        const completedItems = [];
        document.querySelectorAll('.completed-item:not(.item-removing)').forEach(item => {
            const itemNumber = item.querySelector('.completed-item-number').textContent.replace('Item ', '');
            const itemText = item.querySelector('.completed-item-text').textContent;
            const itemDate = item.querySelector('.completed-item-date span').textContent;
            
            completedItems.push({
                itemNumber: itemNumber,
                text: itemText,
                date: itemDate,
                id: item.dataset.item // Store the unique ID
            });
        });
        
        localStorage.setItem(COMPLETED_ITEMS_KEY, JSON.stringify(completedItems));
    }
    
    // Load completed items from storage
    function loadCompletedItems() {
        const savedItems = localStorage.getItem(COMPLETED_ITEMS_KEY);
        if (!savedItems) {
            showEmptyState();
            return;
        }
        
        try {
            const completedItems = JSON.parse(savedItems);
            if (completedItems.length === 0) {
                showEmptyState();
                return;
            }
            
            // Clear any existing items first
            document.querySelectorAll('.completed-item').forEach(item => item.remove());
            
            // Add all completed items
            completedItems.forEach(item => {
                const completedItem = document.createElement('div');
                completedItem.className = 'completed-item';
                completedItem.dataset.item = item.id || `${item.itemNumber}-${Date.now()}`; // Fallback for old items
                
                completedItem.innerHTML = `
                    <input type="checkbox" class="completed-item-checkbox">
                    <div class="completed-item-details">
                        <div class="completed-item-number">Item ${item.itemNumber}</div>
                        <div class="completed-item-text">${item.text}</div>
                        <div class="completed-item-date">
                            <i class="far fa-calendar-alt"></i>
                            <span>${item.date}</span>
                        </div>
                    </div>
                `;
                
                // Add event listener to checkbox
                const checkbox = completedItem.querySelector('.completed-item-checkbox');
                checkbox.addEventListener('change', function() {
                    if (this.checked) {
                        completedItem.classList.add('item-removing');
                        setTimeout(() => {
                            completedItem.remove();
                            saveCompletedItems();
                            updateCompletedCount();
                            
                            if (document.querySelectorAll('.completed-item:not(.item-removing)').length === 0) {
                                showEmptyState();
                            }
                        }, 300);
                    }
                });
                
                completedItemsContainer.prepend(completedItem);
            });
            
            updateCompletedCount();
        } catch (e) {
            console.error('Error loading completed items:', e);
            showEmptyState();
        }
    }
    
    // Add input event listeners to all inputs
    function addInputEventListeners() {
        const inputs = document.querySelectorAll('.item-input, .item-date');
        inputs.forEach(input => {
            input.addEventListener('change', saveData);
        });
    }
    
    // Save data to localStorage
    function saveData() {
        const data = {};
        
        for (let i = 1; i <= 78; i++) {
            const textInput = document.getElementById(`item-${i}`);
            const dateInput = document.getElementById(`date-${i}`);
            
            if (textInput && dateInput) {
                data[i] = {
                    text: textInput.value,
                    date: dateInput.value
                };
            }
        }
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        
        // Show save feedback
        const feedback = document.createElement('div');
        feedback.className = 'save-feedback';
        feedback.textContent = 'Changes saved!';
        feedback.style.position = 'fixed';
        feedback.style.bottom = '20px';
        feedback.style.right = '20px';
        feedback.style.backgroundColor = 'var(--success-color)';
        feedback.style.color = 'white';
        feedback.style.padding = '10px 20px';
        feedback.style.borderRadius = 'var(--border-radius)';
        feedback.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
        feedback.style.zIndex = '1000';
        feedback.style.animation = 'fadeIn 0.3s ease-out';
        
        document.body.appendChild(feedback);
        
        // Remove feedback after 2 seconds
        setTimeout(() => {
            feedback.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => feedback.remove(), 300);
        }, 2000);
    }
    
    // Load saved data from localStorage
    function loadSavedData() {
        const savedData = localStorage.getItem(STORAGE_KEY);
        
        if (savedData) {
            const data = JSON.parse(savedData);
            
            for (const [key, value] of Object.entries(data)) {
                const textInput = document.getElementById(`item-${key}`);
                const dateInput = document.getElementById(`date-${key}`);
                
                if (textInput && dateInput) {
                    textInput.value = value.text || '';
                    dateInput.value = value.date || '';
                }
            }
        }
    }
    
    // Clear all data
    function clearAllData() {
        if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(COMPLETED_ITEMS_KEY);
            
            // Reset all inputs
            const inputs = document.querySelectorAll('.item-input, .item-date, .item-complete-checkbox');
            inputs.forEach(input => {
                if (input.type === 'checkbox') {
                    input.checked = false;
                } else {
                    input.value = '';
                }
            });
            
            // Clear completed items with animation
            document.querySelectorAll('.completed-item').forEach(item => {
                item.classList.add('item-removing');
                setTimeout(() => item.remove(), 300);
            });
            
            // Show empty state
            showEmptyState();
            updateCompletedCount();
            
            // Show feedback
            showFeedback('All data cleared!', 'var(--danger-color)');
        }
    }
    
    // Helper function to show feedback messages
    function showFeedback(message, backgroundColor = 'var(--success-color)') {
        const feedback = document.createElement('div');
        feedback.className = 'save-feedback';
        feedback.textContent = message;
        feedback.style.position = 'fixed';
        feedback.style.bottom = '20px';
        feedback.style.right = '20px';
        feedback.style.backgroundColor = backgroundColor;
        feedback.style.color = 'white';
        feedback.style.padding = '10px 20px';
        feedback.style.borderRadius = 'var(--border-radius)';
        feedback.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
        feedback.style.zIndex = '1000';
        feedback.style.animation = 'fadeIn 0.3s ease-out';
        
        document.body.appendChild(feedback);
        
        // Remove feedback after 2 seconds
        setTimeout(() => {
            feedback.style.animation = 'fadeOut 0.3s ease-out';
            setTimeout(() => feedback.remove(), 300);
        }, 2000);
    }
    
    // Add fadeOut animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeOut {
            from { opacity: 1; transform: translateY(0); }
            to { opacity: 0; transform: translateY(10px); }
        }
    `;
    document.head.appendChild(style);
    
    // Event listeners
    saveBtn.addEventListener('click', saveData);
    clearBtn.addEventListener('click', clearAllData);
    
    // Generate the items when the page loads
    generateItems();
    
    // Auto-save when user stops typing (with debounce)
    let timeoutId;
    document.addEventListener('input', (e) => {
        if (e.target.classList.contains('item-input')) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(saveData, 1000);
        }
    });
    
    // Auto-save when date changes
    document.addEventListener('change', (e) => {
        if (e.target.classList.contains('item-date')) {
            saveData();
        }
    });
});
