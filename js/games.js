// Basketball Shooting Game
class BasketballGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.isGamePaused = false;
        
        // Game state
        this.score = 0;
        this.shots = 0;
        this.madeShots = 0;
        this.streak = 0;
        this.maxStreak = 0;
        
        // Ball properties
        this.ball = {
            x: 100,
            y: 350,
            radius: 15,
            vx: 0,
            vy: 0,
            isMoving: false,
            trail: []
        };
        
        // Hoop properties
        this.hoop = {
            x: 500,
            y: 150,
            width: 80,
            height: 10,
            rimRadius: 40
        };
        
        // Shooting mechanics
        this.isAiming = false;
        this.aimStartX = 0;
        this.aimStartY = 0;
        this.aimCurrentX = 0;
        this.aimCurrentY = 0;
        this.power = 0;
        this.maxPower = 100;
        this.powerIncreaseRate = 2;
        
        // Physics
        this.gravity = 0.3;
        this.bounce = 0.6;
        this.friction = 0.98;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.gameLoop();
        this.updateUI();
    }
    
    setupEventListeners() {
        this.canvas.addEventListener('mousedown', (e) => this.startAim(e));
        this.canvas.addEventListener('mousemove', (e) => this.updateAim(e));
        this.canvas.addEventListener('mouseup', (e) => this.shoot(e));
        
        // Touch events for mobile
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            const mouseEvent = new MouseEvent('mouseup', {});
            this.canvas.dispatchEvent(mouseEvent);
        });
    }
    
    startAim(e) {
        if (this.isGamePaused || this.ball.isMoving) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Check if click is near the ball
        const distance = Math.sqrt((x - this.ball.x) ** 2 + (y - this.ball.y) ** 2);
        if (distance <= this.ball.radius + 20) {
            this.isAiming = true;
            this.aimStartX = this.ball.x;
            this.aimStartY = this.ball.y;
            this.aimCurrentX = x;
            this.aimCurrentY = y;
            this.power = 0;
        }
    }
    
    updateAim(e) {
        if (!this.isAiming) return;
        
        const rect = this.canvas.getBoundingClientRect();
        this.aimCurrentX = e.clientX - rect.left;
        this.aimCurrentY = e.clientY - rect.top;
        
        // Increase power while aiming
        this.power = Math.min(this.power + this.powerIncreaseRate, this.maxPower);
        this.updatePowerUI();
    }
    
    shoot(e) {
        if (!this.isAiming) return;
        
        this.isAiming = false;
        this.shots++;
        
        // Calculate shot direction and power
        const dx = this.aimCurrentX - this.aimStartX;
        const dy = this.aimCurrentY - this.aimStartY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
            const normalizedDx = dx / distance;
            const normalizedDy = dy / distance;
            
            // Apply power and direction
            this.ball.vx = normalizedDx * (this.power / 10);
            this.ball.vy = normalizedDy * (this.power / 10);
            this.ball.isMoving = true;
        }
        
        this.power = 0;
        this.updatePowerUI();
        this.updateUI();
    }
    
    update() {
        if (this.isGamePaused) return;
        
        if (this.ball.isMoving) {
            // Update ball position
            this.ball.x += this.ball.vx;
            this.ball.y += this.ball.vy;
            
            // Apply gravity
            this.ball.vy += this.gravity;
            
            // Apply friction
            this.ball.vx *= this.friction;
            this.ball.vy *= this.friction;
            
            // Add to trail
            this.ball.trail.push({x: this.ball.x, y: this.ball.y});
            if (this.ball.trail.length > 10) {
                this.ball.trail.shift();
            }
            
            // Check for hoop collision
            this.checkHoopCollision();
            
            // Check for ground collision
            if (this.ball.y + this.ball.radius >= this.canvas.height - 20) {
                this.ball.y = this.canvas.height - 20 - this.ball.radius;
                this.ball.vy *= -this.bounce;
                this.ball.vx *= this.friction;
                
                // Stop ball if velocity is very low
                if (Math.abs(this.ball.vy) < 1 && Math.abs(this.ball.vx) < 1) {
                    this.ball.isMoving = false;
                    this.ball.trail = [];
                    this.resetBall();
                }
            }
            
            // Check for wall collisions
            if (this.ball.x - this.ball.radius <= 0 || this.ball.x + this.ball.radius >= this.canvas.width) {
                this.ball.vx *= -this.bounce;
                this.ball.x = Math.max(this.ball.radius, Math.min(this.canvas.width - this.ball.radius, this.ball.x));
            }
            
            // Check if ball went out of bounds
            if (this.ball.y > this.canvas.height + 50) {
                this.ball.isMoving = false;
                this.ball.trail = [];
                this.resetBall();
            }
        }
    }
    
    checkHoopCollision() {
        const ballCenterX = this.ball.x;
        const ballCenterY = this.ball.y;
        const hoopCenterX = this.hoop.x + this.hoop.width / 2;
        const hoopCenterY = this.hoop.y + this.hoop.height / 2;
        
        // Check if ball is near the hoop
        const distance = Math.sqrt((ballCenterX - hoopCenterX) ** 2 + (ballCenterY - hoopCenterY) ** 2);
        
        if (distance < this.hoop.rimRadius + this.ball.radius) {
            // Check if ball is going down (scoring)
            if (this.ball.vy > 0 && ballCenterY > hoopCenterY) {
                this.score += 10;
                this.madeShots++;
                this.streak++;
                this.maxStreak = Math.max(this.maxStreak, this.streak);
                
                // Add bonus for streak
                if (this.streak > 1) {
                    this.score += this.streak * 5;
                }
                
                this.ball.isMoving = false;
                this.ball.trail = [];
                this.resetBall();
                this.updateUI();
                
                // Show score animation
                this.showScoreAnimation(hoopCenterX, hoopCenterY);
            }
        }
    }
    
    showScoreAnimation(x, y) {
        // Create floating score text
        const scoreText = document.createElement('div');
        scoreText.textContent = `+${10 + (this.streak > 1 ? (this.streak - 1) * 5 : 0)}`;
        scoreText.style.position = 'absolute';
        scoreText.style.left = x + 'px';
        scoreText.style.top = y + 'px';
        scoreText.style.color = '#28a745';
        scoreText.style.fontSize = '24px';
        scoreText.style.fontWeight = 'bold';
        scoreText.style.pointerEvents = 'none';
        scoreText.style.zIndex = '1000';
        scoreText.style.animation = 'fadeUp 1s ease-out forwards';
        
        document.body.appendChild(scoreText);
        
        setTimeout(() => {
            document.body.removeChild(scoreText);
        }, 1000);
    }
    
    resetBall() {
        this.ball.x = 100;
        this.ball.y = 350;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.isMoving = false;
        this.ball.trail = [];
        
        // Reset streak if shot was missed
        if (this.shots > this.madeShots) {
            this.streak = 0;
        }
    }
    
    render() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background elements
        this.drawBackground();
        
        // Draw hoop
        this.drawHoop();
        
        // Draw ball trail
        this.drawBallTrail();
        
        // Draw ball
        this.drawBall();
        
        // Draw aim line
        if (this.isAiming) {
            this.drawAimLine();
        }
    }
    
    drawBackground() {
        // Draw court lines
        this.ctx.strokeStyle = '#8B4513';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.canvas.height - 20);
        this.ctx.lineTo(this.canvas.width, this.canvas.height - 20);
        this.ctx.stroke();
        
        // Draw free throw line
        this.ctx.beginPath();
        this.ctx.arc(200, this.canvas.height - 20, 100, 0, Math.PI, true);
        this.ctx.stroke();
    }
    
    drawHoop() {
        // Draw backboard
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fillRect(this.hoop.x - 5, this.hoop.y - 30, this.hoop.width + 10, 40);
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(this.hoop.x - 5, this.hoop.y - 30, this.hoop.width + 10, 40);
        
        // Draw rim
        this.ctx.strokeStyle = '#FF6B35';
        this.ctx.lineWidth = 4;
        this.ctx.beginPath();
        this.ctx.arc(this.hoop.x + this.hoop.width / 2, this.hoop.y + this.hoop.height / 2, this.hoop.rimRadius, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // Draw net
        this.ctx.strokeStyle = '#FFFFFF';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const startX = this.hoop.x + this.hoop.width / 2 + Math.cos(angle) * this.hoop.rimRadius;
            const startY = this.hoop.y + this.hoop.height / 2 + Math.sin(angle) * this.hoop.rimRadius;
            const endY = startY + 20;
            
            this.ctx.beginPath();
            this.ctx.moveTo(startX, startY);
            this.ctx.lineTo(startX, endY);
            this.ctx.stroke();
        }
    }
    
    drawBall() {
        // Draw ball shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        this.ctx.beginPath();
        this.ctx.ellipse(this.ball.x, this.canvas.height - 15, this.ball.radius * 0.8, this.ball.radius * 0.3, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw ball
        const gradient = this.ctx.createRadialGradient(
            this.ball.x - 5, this.ball.y - 5, 0,
            this.ball.x, this.ball.y, this.ball.radius
        );
        gradient.addColorStop(0, '#FFD700');
        gradient.addColorStop(1, '#FF8C00');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw ball lines
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // Draw ball lines
        this.ctx.beginPath();
        this.ctx.moveTo(this.ball.x - this.ball.radius, this.ball.y);
        this.ctx.lineTo(this.ball.x + this.ball.radius, this.ball.y);
        this.ctx.moveTo(this.ball.x, this.ball.y - this.ball.radius);
        this.ctx.lineTo(this.ball.x, this.ball.y + this.ball.radius);
        this.ctx.stroke();
    }
    
    drawBallTrail() {
        this.ctx.strokeStyle = 'rgba(255, 140, 0, 0.3)';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        
        for (let i = 0; i < this.ball.trail.length - 1; i++) {
            const alpha = i / this.ball.trail.length;
            this.ctx.globalAlpha = alpha;
            this.ctx.beginPath();
            this.ctx.arc(this.ball.trail[i].x, this.ball.trail[i].y, this.ball.radius * alpha, 0, Math.PI * 2);
            this.ctx.stroke();
        }
        
        this.ctx.globalAlpha = 1;
    }
    
    drawAimLine() {
        this.ctx.strokeStyle = 'rgba(255, 0, 0, 0.7)';
        this.ctx.lineWidth = 3;
        this.ctx.setLineDash([5, 5]);
        this.ctx.beginPath();
        this.ctx.moveTo(this.aimStartX, this.aimStartY);
        this.ctx.lineTo(this.aimCurrentX, this.aimCurrentY);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
        
        // Draw power indicator
        const powerLength = (this.power / this.maxPower) * 50;
        this.ctx.strokeStyle = `hsl(${120 - (this.power / this.maxPower) * 120}, 100%, 50%)`;
        this.ctx.lineWidth = 5;
        this.ctx.beginPath();
        this.ctx.moveTo(this.aimStartX, this.aimStartY);
        const endX = this.aimStartX + (this.aimCurrentX - this.aimStartX) * (powerLength / 50);
        const endY = this.aimStartY + (this.aimCurrentY - this.aimStartY) * (powerLength / 50);
        this.ctx.lineTo(endX, endY);
        this.ctx.stroke();
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('shots').textContent = this.shots;
        document.getElementById('accuracy').textContent = this.shots > 0 ? Math.round((this.madeShots / this.shots) * 100) + '%' : '0%';
        document.getElementById('streak').textContent = this.streak;
    }
    
    updatePowerUI() {
        const powerPercent = Math.round((this.power / this.maxPower) * 100);
        document.getElementById('powerFill').style.width = powerPercent + '%';
        document.getElementById('powerText').textContent = powerPercent + '%';
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    startNewGame() {
        this.score = 0;
        this.shots = 0;
        this.madeShots = 0;
        this.streak = 0;
        this.maxStreak = 0;
        this.resetBall();
        this.updateUI();
    }
    
    resetScore() {
        this.startNewGame();
    }
    
    togglePause() {
        this.isGamePaused = !this.isGamePaused;
    }
}

// Initialize game when page loads
let game;

window.addEventListener('load', () => {
    game = new BasketballGame();
});

// Global functions for buttons
function startNewGame() {
    if (game) game.startNewGame();
}

function resetScore() {
    if (game) game.resetScore();
}

function togglePause() {
    if (game) game.togglePause();
}

// Add CSS animation for score text
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeUp {
        0% {
            opacity: 1;
            transform: translateY(0);
        }
        100% {
            opacity: 0;
            transform: translateY(-50px);
        }
    }
`;
document.head.appendChild(style);
