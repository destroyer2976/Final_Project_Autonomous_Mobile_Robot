// Fire Detection System
class FireDetectionSystem {
    constructor() {
        this.isRunning = false;
        this.fireCoordinates = null;
        this.statusInterval = null;
        this.videoElement = document.getElementById('video_feed');
        this.statusElement = document.getElementById('fire_status');
        this.coordinatesElement = document.getElementById('fire_coordinates');
        this.initializeUI();
    }

    initializeUI() {
        // Create status display
        this.statusElement = document.createElement('div');
        this.statusElement.id = 'fire_status';
        this.statusElement.style.position = 'absolute';
        this.statusElement.style.top = '10px';
        this.statusElement.style.left = '10px';
        this.statusElement.style.backgroundColor = 'rgba(0,0,0,0.7)';
        this.statusElement.style.color = 'white';
        this.statusElement.style.padding = '5px';
        this.statusElement.style.borderRadius = '5px';
        document.body.appendChild(this.statusElement);

        // Create coordinates display
        this.coordinatesElement = document.createElement('div');
        this.coordinatesElement.id = 'fire_coordinates';
        this.coordinatesElement.style.position = 'absolute';
        this.coordinatesElement.style.top = '40px';
        this.coordinatesElement.style.left = '10px';
        this.coordinatesElement.style.backgroundColor = 'rgba(0,0,0,0.7)';
        this.coordinatesElement.style.color = 'white';
        this.coordinatesElement.style.padding = '5px';
        this.coordinatesElement.style.borderRadius = '5px';
        document.body.appendChild(this.coordinatesElement);
    }

    async startDetection() {
        try {
            const response = await fetch('/fire_detection', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ action: 'start' })
            });
            
            const data = await response.json();
            if (data.success) {
                this.isRunning = true;
                this.startStatusUpdates();
                this.updateStatus('Fire detection started', 'success');
            } else {
                this.updateStatus(data.message, 'error');
            }
        } catch (error) {
            this.updateStatus('Failed to start detection', 'error');
            console.error('Error:', error);
        }
    }

    async stopDetection() {
        try {
            const response = await fetch('/fire_detection', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ action: 'stop' })
            });
            
            const data = await response.json();
            if (data.success) {
                this.isRunning = false;
                this.stopStatusUpdates();
                this.updateStatus('Fire detection stopped', 'info');
            } else {
                this.updateStatus(data.message, 'error');
            }
        } catch (error) {
            this.updateStatus('Failed to stop detection', 'error');
            console.error('Error:', error);
        }
    }

    async manualFire(duration = 0.5) {
        try {
            const response = await fetch('/fire_detection', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    action: 'fire',
                    duration: duration 
                })
            });
            
            const data = await response.json();
            if (data.success) {
                this.updateStatus(`Manual fire triggered for ${duration}s`, 'success');
            } else {
                this.updateStatus(data.message, 'error');
            }
        } catch (error) {
            this.updateStatus('Failed to trigger manual fire', 'error');
            console.error('Error:', error);
        }
    }

    async updateSettings(settings) {
        try {
            const response = await fetch('/fire_detection', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    action: 'settings',
                    ...settings
                })
            });
            
            const data = await response.json();
            if (data.success) {
                this.updateStatus('Settings updated', 'success');
            } else {
                this.updateStatus(data.message, 'error');
            }
        } catch (error) {
            this.updateStatus('Failed to update settings', 'error');
            console.error('Error:', error);
        }
    }

    async getStatus() {
        try {
            const response = await fetch('/fire_detection');
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error getting status:', error);
            return null;
        }
    }

    startStatusUpdates() {
        this.statusInterval = setInterval(async () => {
            const status = await this.getStatus();
            if (status) {
                this.updateUI(status);
            }
        }, 1000);
    }

    stopStatusUpdates() {
        if (this.statusInterval) {
            clearInterval(this.statusInterval);
            this.statusInterval = null;
        }
    }

    updateUI(status) {
        // Update status display
        let statusText = 'Status: ';
        let statusColor = 'white';
        
        if (!status.available) {
            statusText += 'Not Available';
            statusColor = 'red';
        } else if (!status.connected) {
            statusText += 'Disconnected';
            statusColor = 'orange';
        } else if (status.running) {
            statusText += 'Running';
            statusColor = 'green';
        } else {
            statusText += 'Stopped';
            statusColor = 'gray';
        }
        
        this.statusElement.innerHTML = statusText;
        this.statusElement.style.color = statusColor;

        // Update coordinates display
        if (status.coordinates) {
            this.coordinatesElement.innerHTML = `Fire detected at: (${status.coordinates.join(', ')})`;
            this.coordinatesElement.style.display = 'block';
        } else {
            this.coordinatesElement.style.display = 'none';
        }
    }

    updateStatus(message, type) {
        const statusColors = {
            'success': 'green',
            'error': 'red',
            'info': 'blue'
        };
        
        this.statusElement.innerHTML = message;
        this.statusElement.style.color = statusColors[type] || 'white';
        
        // Clear message after 3 seconds
        setTimeout(() => {
            if (this.isRunning) {
                this.statusElement.innerHTML = 'Status: Running';
                this.statusElement.style.color = 'green';
            } else {
                this.statusElement.innerHTML = 'Status: Stopped';
                this.statusElement.style.color = 'gray';
            }
        }, 3000);
    }
}

// Initialize fire detection system when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.fireDetectionSystem = new FireDetectionSystem();
}); 