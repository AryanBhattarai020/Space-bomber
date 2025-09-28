class SpaceDodgeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = 'homepage'; // homepage, playing, paused, gameOver
        
        // Game settings
        this.difficulty = 'medium';
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.gameSpeed = 1;
        
        // Audio context for sound effects
        this.audioContext = null;
        this.sounds = {};
        
        // Game objects
        this.spaceships = [];
        this.bullets = [];
        this.particles = [];
        this.powerUps = [];
        
        // Power-up system
        this.powerUpTimer = 0;
        this.powerUpInterval = 15000; // 15 seconds
        this.activePowerUps = {
            rapidFire: false,
            multiShot: false,
            shield: false
        };
        this.powerUpDuration = 5000; // 5 seconds
        
        // Player
        this.player = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 50,
            width: 40,
            height: 30,
            speed: 5
        };
        
        // Game timing
        this.lastTime = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 2000; // milliseconds
        this.shootTimer = 0;
        this.shootInterval = 200; // milliseconds between shots
        
        // Mouse tracking
        this.mouseX = this.canvas.width / 2;
        this.mouseY = this.canvas.height - 50;
        this.mouseDown = false;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.initAudio();
        this.gameLoop();
    }
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    playSound(frequency, duration, type = 'sine') {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }
    
    setupEventListeners() {
        // Homepage controls
        document.getElementById('startGame').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('difficulty').addEventListener('change', (e) => {
            this.difficulty = e.target.value;
        });
        
        // Game controls
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('homeBtn').addEventListener('click', () => {
            this.returnHome();
        });
        
        document.getElementById('homeBtn2').addEventListener('click', () => {
            this.returnHome();
        });
        
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restartGame();
        });
        
        // Mouse controls
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('mousedown', (e) => {
            if (this.gameState === 'playing') {
                this.mouseDown = true;
                this.shootImmediate();
            }
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            this.mouseDown = false;
        });
        
        this.canvas.addEventListener('mouseleave', (e) => {
            this.mouseDown = false;
        });
        
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (this.gameState === 'playing') {
                if (e.code === 'Space') {
                    e.preventDefault();
                    this.shootImmediate();
                } else if (e.code === 'KeyP') {
                    this.togglePause();
                }
            }
        });
    }
    
    startGame() {
        this.gameState = 'playing';
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.spaceships = [];
        this.bullets = [];
        this.particles = [];
        this.powerUps = [];
        this.activePowerUps = {
            rapidFire: false,
            multiShot: false,
            shield: false
        };
        
        // Set difficulty-based settings
        this.setDifficultySettings();
        
        document.getElementById('homepage').classList.add('hidden');
        document.getElementById('gameContainer').classList.remove('hidden');
        
        this.updateUI();
    }
    
    setDifficultySettings() {
        switch (this.difficulty) {
            case 'easy':
                this.spawnInterval = 3000;
                this.gameSpeed = 0.8;
                break;
            case 'medium':
                this.spawnInterval = 2000;
                this.gameSpeed = 1;
                break;
            case 'hard':
                this.spawnInterval = 1500;
                this.gameSpeed = 1.3;
                break;
            case 'insane':
                this.spawnInterval = 1000;
                this.gameSpeed = 1.6;
                break;
        }
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            document.getElementById('pauseBtn').textContent = 'Resume';
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            document.getElementById('pauseBtn').textContent = 'Pause';
        }
    }
    
    returnHome() {
        this.gameState = 'homepage';
        document.getElementById('homepage').classList.remove('hidden');
        document.getElementById('gameContainer').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
    }
    
    restartGame() {
        this.startGame();
        document.getElementById('gameOverScreen').classList.add('hidden');
    }
    
    gameLoop(currentTime = 0) {
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        if (this.gameState === 'playing') {
            this.update(deltaTime);
        }
        
        this.render();
        requestAnimationFrame((time) => this.gameLoop(time));
    }
    
    update(deltaTime) {
        // Update player position based on mouse
        this.player.x = this.mouseX;
        this.player.y = this.mouseY;
        
        // Handle continuous shooting when mouse is held down
        if (this.mouseDown && this.gameState === 'playing') {
            this.shoot();
        }
        
        // Keep player in bounds
        this.player.x = Math.max(this.player.width / 2, 
                       Math.min(this.canvas.width - this.player.width / 2, this.player.x));
        this.player.y = Math.max(this.player.height / 2, 
                       Math.min(this.canvas.height - this.player.height / 2, this.player.y));
        
        // Spawn spaceships
        this.spawnTimer += deltaTime;
        if (this.spawnTimer >= this.spawnInterval) {
            this.spawnSpaceship();
            this.spawnTimer = 0;
        }
        
        // Spawn power-ups
        this.powerUpTimer += deltaTime;
        if (this.powerUpTimer >= this.powerUpInterval) {
            this.spawnPowerUp();
            this.powerUpTimer = 0;
        }
        
        // Update spaceships
        this.spaceships.forEach((spaceship, index) => {
            spaceship.y += spaceship.speed * this.gameSpeed;
            
            // Remove spaceships that are off screen
            if (spaceship.y > this.canvas.height) {
                this.spaceships.splice(index, 1);
                this.loseLife();
            }
        });
        
        // Update bullets
        this.bullets.forEach((bullet, index) => {
            bullet.y -= bullet.speed;
            
            // Remove bullets that are off screen
            if (bullet.y < 0) {
                this.bullets.splice(index, 1);
            }
        });
        
        // Update particles
        this.particles.forEach((particle, index) => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.life -= 0.02;
            
            if (particle.life <= 0) {
                this.particles.splice(index, 1);
            }
        });
        
        // Update power-ups
        this.powerUps.forEach((powerUp, index) => {
            powerUp.y += powerUp.speed;
            
            if (powerUp.y > this.canvas.height) {
                this.powerUps.splice(index, 1);
            }
        });
        
        // Check collisions
        this.checkCollisions();
        this.checkPowerUpCollisions();
        
        // Level progression
        this.updateLevel();
        
        // Check game over
        if (this.lives <= 0) {
            this.gameOver();
        }
    }
    
    spawnSpaceship() {
        const spaceship = {
            x: Math.random() * (this.canvas.width - 40) + 20,
            y: -30,
            width: 30,
            height: 25,
            speed: 2 + Math.random() * 2,
            type: Math.floor(Math.random() * 3) // Different types for variety
        };
        
        this.spaceships.push(spaceship);
    }
    
    shoot() {
        this.shootTimer += 16; // Approximate frame time
        
        const shootRate = this.activePowerUps.rapidFire ? 50 : this.shootInterval;
        
        if (this.shootTimer >= shootRate) {
            this.createBullet();
            this.shootTimer = 0;
        }
    }
    
    shootImmediate() {
        this.createBullet();
    }
    
    createBullet() {
        if (this.activePowerUps.multiShot) {
            // Triple shot
            for (let i = -1; i <= 1; i++) {
                const bullet = {
                    x: this.player.x + (i * 15),
                    y: this.player.y - 20,
                    width: 4,
                    height: 10,
                    speed: 8
                };
                this.bullets.push(bullet);
            }
            console.log('Multi-shot created, bullets:', this.bullets.length);
        } else {
            // Single shot
            const bullet = {
                x: this.player.x,
                y: this.player.y - 20,
                width: 4,
                height: 10,
                speed: 8
            };
            this.bullets.push(bullet);
            console.log('Single shot created, bullets:', this.bullets.length);
        }
        
        this.playSound(800, 0.1, 'square'); // Shooting sound
    }
    
    checkCollisions() {
        // Check bullet-spaceship collisions
        // Use reverse iteration to avoid index issues when removing items
        for (let bulletIndex = this.bullets.length - 1; bulletIndex >= 0; bulletIndex--) {
            const bullet = this.bullets[bulletIndex];
            
            for (let spaceshipIndex = this.spaceships.length - 1; spaceshipIndex >= 0; spaceshipIndex--) {
                const spaceship = this.spaceships[spaceshipIndex];
                
                if (this.isColliding(bullet, spaceship)) {
                    // Create explosion particles
                    this.createExplosion(spaceship.x + spaceship.width / 2, spaceship.y + spaceship.height / 2);
                    
                    // Play explosion sound
                    this.playSound(200, 0.3, 'sawtooth');
                    
                    // Remove bullet and spaceship
                    this.bullets.splice(bulletIndex, 1);
                    this.spaceships.splice(spaceshipIndex, 1);
                    
                    // Increase score
                    this.score += 10;
                    this.updateUI();
                    
                    // Debug: Log collision
                    console.log('Collision detected! Score:', this.score);
                    
                    // Break out of inner loop since bullet is destroyed
                    break;
                }
            }
        }
    }
    
    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    spawnPowerUp() {
        const powerUpTypes = ['rapidFire', 'multiShot', 'shield'];
        const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
        
        const powerUp = {
            x: Math.random() * (this.canvas.width - 30) + 15,
            y: -30,
            width: 25,
            height: 25,
            speed: 1,
            type: type
        };
        
        this.powerUps.push(powerUp);
    }
    
    checkPowerUpCollisions() {
        this.powerUps.forEach((powerUp, powerUpIndex) => {
            if (this.isColliding(this.player, powerUp)) {
                this.activatePowerUp(powerUp.type);
                this.powerUps.splice(powerUpIndex, 1);
                this.playSound(600, 0.2, 'sine'); // Power-up sound
            }
        });
    }
    
    activatePowerUp(type) {
        this.activePowerUps[type] = true;
        
        // Deactivate after duration
        setTimeout(() => {
            this.activePowerUps[type] = false;
        }, this.powerUpDuration);
    }
    
    createExplosion(x, y) {
        for (let i = 0; i < 8; i++) {
            const particle = {
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                life: 1,
                color: `hsl(${Math.random() * 60 + 20}, 100%, 50%)`
            };
            this.particles.push(particle);
        }
    }
    
    loseLife() {
        this.lives--;
        this.playSound(150, 0.5, 'triangle'); // Life lost sound
        this.updateUI();
    }
    
    updateLevel() {
        const newLevel = Math.floor(this.score / 100) + 1;
        if (newLevel > this.level) {
            this.level = newLevel;
            this.gameSpeed += 0.1; // Increase speed each level
            this.spawnInterval = Math.max(500, this.spawnInterval - 100); // Faster spawning
            this.playSound(1000, 0.2, 'sine'); // Level up sound
        }
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('level').textContent = this.level;
        
        // Update power-up status
        const activePowerUps = Object.keys(this.activePowerUps).filter(key => this.activePowerUps[key]);
        const powerUpStatus = activePowerUps.length > 0 ? activePowerUps.join(', ') : 'None';
        document.getElementById('powerupStatus').textContent = powerUpStatus;
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalLevel').textContent = this.level;
        document.getElementById('gameOverScreen').classList.remove('hidden');
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (this.gameState === 'playing' || this.gameState === 'paused') {
            // Draw stars background
            this.drawStars();
            
            // Draw player
            this.drawPlayer();
            
            // Draw spaceships
            this.spaceships.forEach(spaceship => this.drawSpaceship(spaceship));
            
            // Draw bullets
            this.bullets.forEach(bullet => this.drawBullet(bullet));
            
            // Draw particles
            this.particles.forEach(particle => this.drawParticle(particle));
            
            // Draw power-ups
            this.powerUps.forEach(powerUp => this.drawPowerUp(powerUp));
            
            // Draw pause overlay
            if (this.gameState === 'paused') {
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
                this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
                
                this.ctx.fillStyle = '#00ffff';
                this.ctx.font = '48px Orbitron';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
            }
        }
    }
    
    drawStars() {
        this.ctx.fillStyle = '#fff';
        for (let i = 0; i < 50; i++) {
            const x = (i * 37) % this.canvas.width;
            const y = (i * 23 + Date.now() * 0.01) % this.canvas.height;
            this.ctx.fillRect(x, y, 1, 1);
        }
    }
    
    drawPlayer() {
        const { x, y, width, height } = this.player;
        
        // Player ship glow
        this.ctx.shadowColor = '#00ffff';
        this.ctx.shadowBlur = 20;
        this.ctx.fillStyle = '#00ffff';
        this.ctx.fillRect(x - width / 2, y - height / 2, width, height);
        this.ctx.shadowBlur = 0;
        
        // Player ship body
        this.ctx.fillStyle = '#00ffff';
        this.ctx.fillRect(x - width / 2, y - height / 2, width, height);
        
        // Player ship details
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(x - width / 2 + 5, y - height / 2 + 5, width - 10, height - 10);
        
        // Player ship cockpit
        this.ctx.fillStyle = '#0000ff';
        this.ctx.fillRect(x - width / 2 + 8, y - height / 2 + 8, width - 16, height - 16);
        
        // Engine glow
        this.ctx.shadowColor = '#00ffff';
        this.ctx.shadowBlur = 15;
        this.ctx.fillStyle = '#00ffff';
        this.ctx.fillRect(x - 2, y + height / 2, 4, 8);
        this.ctx.shadowBlur = 0;
    }
    
    drawSpaceship(spaceship) {
        const { x, y, width, height, type } = spaceship;
        
        // Different colors for different types
        const colors = ['#ff4444', '#ff8844', '#44ff44'];
        const color = colors[type];
        
        // Spaceship glow
        this.ctx.shadowColor = color;
        this.ctx.shadowBlur = 15;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, width, height);
        this.ctx.shadowBlur = 0;
        
        // Spaceship body
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, width, height);
        
        // Spaceship details
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
        
        // Spaceship cockpit
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(x + 4, y + 4, width - 8, height - 8);
        
        // Engine trails
        this.ctx.shadowColor = color;
        this.ctx.shadowBlur = 10;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x + width/2 - 1, y + height, 2, 6);
        this.ctx.shadowBlur = 0;
    }
    
    drawBullet(bullet) {
        const { x, y, width, height } = bullet;
        
        // Bullet glow
        this.ctx.shadowColor = '#ffff00';
        this.ctx.shadowBlur = 10;
        this.ctx.fillStyle = '#ffff00';
        this.ctx.fillRect(x - width / 2, y, width, height);
        this.ctx.shadowBlur = 0;
        
        // Bullet body
        this.ctx.fillStyle = '#ffff00';
        this.ctx.fillRect(x - width / 2, y, width, height);
        
        // Bullet trail
        this.ctx.shadowColor = '#ffff00';
        this.ctx.shadowBlur = 8;
        this.ctx.fillStyle = '#ffff00';
        this.ctx.fillRect(x - width / 2, y + height, width, 4);
        this.ctx.shadowBlur = 0;
    }
    
    drawParticle(particle) {
        this.ctx.save();
        this.ctx.globalAlpha = particle.life;
        this.ctx.fillStyle = particle.color;
        this.ctx.fillRect(particle.x, particle.y, 3, 3);
        this.ctx.restore();
    }
    
    drawPowerUp(powerUp) {
        const { x, y, width, height, type } = powerUp;
        
        // Power-up colors
        const colors = {
            rapidFire: '#ff4444',
            multiShot: '#44ff44',
            shield: '#4444ff'
        };
        
        const color = colors[type];
        
        // Power-up glow
        this.ctx.shadowColor = color;
        this.ctx.shadowBlur = 15;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, width, height);
        this.ctx.shadowBlur = 0;
        
        // Power-up body
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x, y, width, height);
        
        // Power-up symbol
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '16px Orbitron';
        this.ctx.textAlign = 'center';
        
        let symbol = '';
        switch (type) {
            case 'rapidFire': symbol = '⚡'; break;
            case 'multiShot': symbol = '💥'; break;
            case 'shield': symbol = '🛡️'; break;
        }
        
        this.ctx.fillText(symbol, x + width / 2, y + height / 2 + 5);
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new SpaceDodgeGame();
});
