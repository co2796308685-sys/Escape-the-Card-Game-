class ArrayBoom extends Phaser.Scene {
    constructor() {
        super("arrayBoom");

        // Initialize a class variable "my" which is an object.
        // The object has two properties, both of which are objects
        //  - "sprite" holds bindings (pointers) to created sprites
        //  - "text"   holds bindings to created bitmap text objects
        this.my = {sprite: {}, text: {}};

        // Create a property inside "sprite" named "bullet".
        // The bullet property has a value which is an array.
        // This array will hold bindings (pointers) to bullet sprites
        this.my.sprite.bullet = [];   
        this.maxBullets = 10;           // Don't create more than this many bullets
        this.my.sprite.enemy = [];
        
        this.myScore = 0;       // record a score as a class variable
        // More typically want to use a global variable for score, since
        // it will be used across multiple scenes
        this.hp = 10;
        this.isGameOver = false;

        this.lastFired = 0;
        this.fireRate = 200;

        this.my.sprite.enemyBullet = [];
        this.heartsLastShot = 0;
        this.heartsFireRate = 1200;

        this.spadesUnlocked = false;
        this.heartsUnlocked = false;
        this.diamondsUnlocked = false;

        this.lastClubSpawn = 0;
        this.clubSpawnRate = 1000;

        this.lastSpadeSpawn = 0;
        this.spadeSpawnRate = 1800;

        this.lastHeartSpawn = 0;
        this.heartSpawnRate = 2200;

        this.lastDiamondSpawn = 0;
        this.diamondSpawnRate = 3000;
    }

    preload() {
        this.load.setPath("./assets/");
        this.load.image("Alice", "main_character.png");
        this.load.image("fire", "fire.png");
        this.load.image("card_hearts", "card_hearts_A.png");
        this.load.image("card_clubs", "card_clubs_A.png");
        this.load.image("card_diamonds", "card_diamonds_A.png");
        this.load.image("card_spades", "card_spades_A.png");
        this.load.image("enemyBullet_hearts", "card_hearts_suit.png");
        this.load.image("enemyBullet_diamonds", "card_diamonds_suit.png");
        this.load.image("bg", "garden_background.png");

        // For animation
        this.load.image("whitePuff00", "whitePuff00.png");
        this.load.image("whitePuff01", "whitePuff01.png");
        this.load.image("whitePuff02", "whitePuff02.png");
        this.load.image("whitePuff03", "whitePuff03.png");

        // Load the Kenny Rocket Square bitmap font
        // This was converted from TrueType format into Phaser bitmap
        // format using the BMFont tool.
        // BMFont: https://www.angelcode.com/products/bmfont/
        // Tutorial: https://dev.to/omar4ur/how-to-create-bitmap-fonts-for-phaser-js-with-bmfont-2ndc
        this.load.bitmapFont("rocketSquare", "KennyRocketSquare_0.png", "KennyRocketSquare.fnt");

        // Sound asset from the Kenny Music Jingles pack
        // https://kenney.nl/assets/music-jingles
        // TODO: load sound assets here
        this.load.audio("hitSound", "impactMetal_light_000.ogg");
        this.load.audio("backgroundMusic", "上海アリス幻樂団 - 世界は可愛く出来ている.mp3");
    }

    shootAtPlayer(enemy) {
        let my = this.my;

        let dx = my.sprite.Alice.x - enemy.x;
        let dy = my.sprite.Alice.y - enemy.y;

        let dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            dx /= dist;
            dy /= dist;
        }

        let bullet = this.add.sprite(enemy.x, enemy.y, "enemyBullet_hearts");
        bullet.setScale(0.2);
        bullet.speed = 180;
        bullet.dirX = dx;
        bullet.dirY = dy;

        my.sprite.enemyBullet.push(bullet);
    }

    shootSpread(enemy) {
        let my = this.my;

        let directions = [
            { x: -0.5, y: 1 },
            { x: 0, y: 1 },
            { x: 0.5, y: 1 }
        ];

        for (let dir of directions) {
            let bullet = this.add.sprite(enemy.x, enemy.y, "enemyBullet_diamonds");
            bullet.setScale(0.2);
            bullet.speed = 200;

            let dist = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
            bullet.dirX = dir.x / dist;
            bullet.dirY = dir.y / dist;

            my.sprite.enemyBullet.push(bullet);
        }
    }

    create() {
        let my = this.my;

        this.bg = this.add.tileSprite(
            0,
            0,
            game.config.width,
            game.config.height,
            "bg"
        ).setOrigin(0, 0);

        this.darkOverlay = this.add.rectangle(
            0,
            0,
            game.config.width,
            game.config.height,
            0x000000,
            0.6
        ).setOrigin(0, 0);

        my.sprite.Alice = this.add.sprite(game.config.width/2, game.config.height - 40, "Alice");
        my.sprite.Alice.setScale(0.040);

        // Notice that in this approach, we don't create any bullet sprites in create(),
        // and instead wait until we need them, based on the number of space bar presses

        // Create white puff animation
        this.anims.create({
            key: "puff",
            frames: [
                { key: "whitePuff00" },
                { key: "whitePuff01" },
                { key: "whitePuff02" },
                { key: "whitePuff03" },
            ],
            frameRate: 20,    // Note: case sensitive (thank you Ivy!)
            repeat: 5,
            hideOnComplete: true
        });


        // TODO: create sound object(s) here
        this.hitSound = this.sound.add("hitSound");


        // Create key objects
        this.left = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
        this.right = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
        this.up = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
        this.down = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
        this.z = this.input.keyboard.addKey("Z");
        this.shift = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

        // Set movement speeds (in pixels/tick)
        this.playerSpeed = 400;
        this.bulletSpeed = 800;

        // update HTML description
        document.getElementById('description').innerHTML = '<h2>Escape the Card Game!</h2><br>LEFT: left // RIGHT: right // UP: up // DOWN: down // Z: fire/emit // SHIFT: slow down';

        // Put score on screen
        my.text.score = this.add.bitmapText(350, 0, "rocketSquare", "Score " + this.myScore);

        //Put hp on screen
        my.text.hp = this.add.bitmapText(430, 20, "rocketSquare", "HP " + this.hp)

        // Put title on screen
        this.add.text(10, 5, "Escape from Card Game!", {
            fontFamily: 'Times, serif',
            fontSize: 24,
            wordWrap: {
                width: 60
            }
        });

        // TODO: create background music object
        // TODO: start playing background music
        this.bgm = this.sound.add("backgroundMusic", {
            loop: true,
            volume: 0.2
        });

        this.bgm.play();

    }

    update(time, delta) {
        let my = this.my;
        let dt = delta / 1000;

        this.bg.tilePositionY -= 2;

        if (this.time.now > this.lastClubSpawn + this.clubSpawnRate) {
            this.spawnClubs();
            this.lastClubSpawn = this.time.now;
        }

        if (this.myScore >= 200 && this.time.now > this.lastSpadeSpawn + this.spadeSpawnRate) {
            this.spawnSpades();
            this.lastSpadeSpawn = this.time.now;
        }

        if (this.myScore >= 500 && this.time.now > this.lastHeartSpawn + this.heartSpawnRate) {
            this.spawnHearts();
            this.lastHeartSpawn = this.time.now;
        }

        if (this.myScore >= 1000 && this.time.now > this.lastDiamondSpawn + this.diamondSpawnRate) {
            this.spawnDiamonds();
            this.lastDiamondSpawn = this.time.now;
        }

        if (this.myScore >= 200 && this.myScore < 500) {
            this.fireRate = 190;
        }
        else if (this.myScore >= 500 && this.myScore < 1000) {
            this.fireRate = 180;
        }
        else if (this.myScore >= 1000) {
            this.fireRate = 160;
        }

        // Main character:
        // Moving left
        if (this.left.isDown) {
            // Check to make sure the sprite can actually move left
            if (my.sprite.Alice.x > (my.sprite.Alice.displayWidth/2)) {
                if (this.shift.isDown){
                    my.sprite.Alice.x -= this.playerSpeed * dt / 2;
                }
                else{
                    my.sprite.Alice.x -= this.playerSpeed * dt;
                }
            }
        }

        // Moving right
        if (this.right.isDown) {
            // Check to make sure the sprite can actually move right
            if (my.sprite.Alice.x < (game.config.width - (my.sprite.Alice.displayWidth/2))) {
                if (this.shift.isDown){
                    my.sprite.Alice.x += this.playerSpeed * dt / 2;
                }
                else{
                    my.sprite.Alice.x += this.playerSpeed * dt;
                }
            }
        }

        if (this.up.isDown) {
            // Check to make sure the sprite can actually move right
            if (my.sprite.Alice.y > my.sprite.Alice.displayHeight / 2) {
                if (this.shift.isDown){
                    my.sprite.Alice.y -= this.playerSpeed * dt / 2;
                }
                else{
                    my.sprite.Alice.y -= this.playerSpeed * dt;
                }
            }
        }

        if (this.down.isDown) {
            // Check to make sure the sprite can actually move right
            if (my.sprite.Alice.y < game.config.height - my.sprite.Alice.displayHeight / 2) {
                if (this.shift.isDown){
                    my.sprite.Alice.y += this.playerSpeed * dt / 2;
                }
                else{
                    my.sprite.Alice.y += this.playerSpeed * dt;
                }
            }
        }

        // Check for bullet being fired
        if (this.z.isDown) {
            let time = this.time.now;
            if (time > this.lastFired + this.fireRate) {
                my.sprite.bullet.push(this.add.sprite(
                    my.sprite.Alice.x, my.sprite.Alice.y-(my.sprite.Alice.displayHeight/2), "fire")
                );

                this.lastFired = time;
            }
        };

        //Enemy:
        for (let enemy of my.sprite.enemy) {
            //hearts
            if (enemy.visible && enemy.type === "hearts") {
                if (this.time.now > this.heartsLastShot + this.heartsFireRate) {
                    this.shootAtPlayer(enemy);
                    this.heartsLastShot = this.time.now;
                }

                enemy.y += enemy.speedY * dt;
                enemy.x += enemy.speedX * enemy.moveX * dt;

                if (enemy.x > game.config.width - enemy.displayWidth / 2) {
                    enemy.x = game.config.width - enemy.displayWidth / 2;
                    enemy.moveX = -1;
                }

                if (enemy.x < enemy.displayWidth / 2) {
                    enemy.x = enemy.displayWidth / 2;
                    enemy.moveX = 1;
                }

                if (enemy.y > game.config.height + enemy.displayHeight / 2) {
                    enemy.y = -20;
                    enemy.x = Math.random() * game.config.width;
                }
            }

            //clubs
            if (enemy.type === "clubs") {
                enemy.y += enemy.speedY * dt;

                if (enemy.y > game.config.height + enemy.displayHeight / 2) {
                    enemy.y = -20;
                    enemy.x = Math.random() * game.config.width;
                }
            }

            //diamonds
            if (enemy.type === "diamonds") {
                enemy.stateTimer -= delta;

                if (enemy.y < 20) {
                    enemy.y += enemy.speed * dt;
                    continue;
                }

                if (enemy.state === "waiting") {
                    if (enemy.stateTimer <= 0) {
                        enemy.state = "moving";
                        enemy.stateTimer = 500;

                        let angle = Math.random() * Math.PI * 2;
                        enemy.dirX = Math.cos(angle);
                        enemy.dirY = Math.sin(angle);
                    }
                }

                else if (enemy.state === "moving") {
                    enemy.x += enemy.dirX * enemy.speed * dt;
                    enemy.y += enemy.dirY * enemy.speed * dt;

                    if (enemy.x < enemy.displayWidth / 2 || enemy.x > game.config.width - enemy.displayWidth / 2) {
                        enemy.dirX *= -1;
                    }

                    if (enemy.y < enemy.displayHeight / 2 || enemy.y > game.config.height / 2) {
                        enemy.dirY *= -1;
                    }

                    if (enemy.stateTimer <= 0) {
                        enemy.state = "waiting";
                        enemy.stateTimer = 1000;
                        enemy.dirX = 0;
                        enemy.dirY = 0;
                        this.shootSpread(enemy);
                    }
                }
            }

            //spades
            if (enemy.type === "spades") {

                let dx = my.sprite.Alice.x - enemy.x;
                let dy = my.sprite.Alice.y - enemy.y;

                let dist = Math.sqrt(dx * dx + dy * dy);

                if (dist > 0) {
                    dx /= dist;
                    dy /= dist;
                }

                enemy.x += dx * enemy.speed * dt;
                enemy.y += dy * enemy.speed * dt;
            }
        }

        for (let i = my.sprite.enemyBullet.length - 1; i >= 0; i--) {
            let bullet = my.sprite.enemyBullet[i];

            bullet.x += bullet.dirX * bullet.speed * dt;
            bullet.y += bullet.dirY * bullet.speed * dt;

            if (this.collides(bullet, my.sprite.Alice)) {
                this.hp -= 1;
                this.updateHP();

                // Check for game over
                if (this.hp <= 0) {
                    this.gameOver();
                }

                bullet.destroy();
                my.sprite.enemyBullet.splice(i, 1);
                continue;
            }

            if (
                bullet.x < -bullet.displayWidth ||
                bullet.x > game.config.width + bullet.displayWidth ||
                bullet.y < -bullet.displayHeight ||
                bullet.y > game.config.height + bullet.displayHeight
            ) {
                bullet.destroy();
                my.sprite.enemyBullet.splice(i, 1);
            }
        }

        // Remove all of the bullets which are offscreen
        // filter() goes through all of the elements of the array, and
        // only returns those which **pass** the provided test (conditional)
        // In this case, the condition is, is the y value of the bullet
        // greater than zero minus half the display height of the bullet? 
        // (i.e., is the bullet fully offscreen to the top?)
        // We store the array returned from filter() back into the bullet
        // array, overwriting it. 
        // This does have the impact of re-creating the bullet array on every 
        // update() call. 
        my.sprite.bullet = my.sprite.bullet.filter((bullet) => bullet.y > -(bullet.displayHeight/2));

        // Check for collision with the card
        for (let bullet of my.sprite.bullet) {
            for (let enemy of my.sprite.enemy) {
                if (this.collides(enemy, bullet)) {
                    // start animation
                    this.puff = this.add.sprite(enemy.x, enemy.y, "whitePuff03").setScale(0.25).play("puff");
                    // clear out bullet -- put y offscreen, will get reaped next update
                    bullet.y = -100;
                    enemy.visible = false;
                    enemy.x = -100;
                    // Update score
                    this.myScore += enemy.scorePoints;
                    this.updateScore();
                    // TODO: Play collision sound
                    this.hitSound.play();

                    // Have new card appear after end of animation
                    enemy.destroy();
                    enemy.dead = true;
                    my.sprite.enemy = my.sprite.enemy.filter(enemy => !enemy.dead);

                }
            }
        }

        // Collision with player
        for (let enemy of my.sprite.enemy) {
            if (enemy.visible && this.collides(enemy, my.sprite.Alice)) {
                this.hp -= 1;
                this.updateHP();
                
                // Check for game over
                if (this.hp <= 0) {
                    this.gameOver();
                }

                enemy.destroy();
                enemy.dead = true;
            }
        }



        my.sprite.enemy = my.sprite.enemy.filter(enemy => !enemy.dead);

        // Make all of the bullets move
        for (let bullet of my.sprite.bullet) {
            bullet.y -= this.bulletSpeed * dt;
        }

    }

    // A center-radius AABB collision check
    collides(a, b) {
        if (Math.abs(a.x - b.x) > (a.displayWidth/2 + b.displayWidth/2)) return false;
        if (Math.abs(a.y - b.y) > (a.displayHeight/2 + b.displayHeight/2)) return false;
        return true;
    }

    updateScore() {
        let my = this.my;
        my.text.score.setText("Score " + this.myScore);
    }

    updateHP() {
        let my = this.my;
        my.text.hp.setText("HP " + this.hp);
    }

    spawnClubs() {
        let enemy = this.add.sprite(Math.random() * game.config.width, -20, "card_clubs");
        enemy.setScale(0.5);
        enemy.scorePoints = 10;
        enemy.type = "clubs";
        enemy.speedY = 250;

        this.my.sprite.enemy.push(enemy);
    }

    spawnSpades() {
        let enemy = this.add.sprite(Math.random() * game.config.width, -20, "card_spades");
        enemy.setScale(0.5);
        enemy.scorePoints = 15;
        enemy.type = "spades";
        enemy.speed = 120;

        this.my.sprite.enemy.push(enemy);
    }

    spawnHearts() {
        let enemy = this.add.sprite(Math.random() * game.config.width, -20, "card_hearts");
        enemy.setScale(0.5);
        enemy.scorePoints = 25;
        enemy.type = "hearts";
        enemy.speedY = 20;
        enemy.speedX = 200;
        enemy.moveX = 1;

        this.my.sprite.enemy.push(enemy);
    }

    spawnDiamonds() {
        let enemy = this.add.sprite(Math.random() * game.config.width, -20, "card_diamonds");
        enemy.setScale(0.5);
        enemy.scorePoints = 30;
        enemy.type = "diamonds";
        enemy.state = "waiting";
        enemy.stateTimer = 1000;
        enemy.speed = 400;
        enemy.dirX = 0;
        enemy.dirY = 0;

        this.my.sprite.enemy.push(enemy);
    }

    gameOver() {
        if (this.isGameOver) return;

        this.isGameOver = true;

        this.bgm.stop();

        this.add.text(game.config.width / 2, game.config.height / 2, "GAME OVER", {
            fontFamily: "Arial",
            fontSize: "64px",
            color: "#ff0000"
        }).setOrigin(0.5);

        this.add.text(game.config.width / 2 - 20, game.config.height / 2 + 60, "FINAL SCORE: " + this.myScore, {
            fontFamily: "Arial",
            fontSize: "64px",
            color: "#ff0000"
        }).setOrigin(0.5);

        this.scene.pause();
    }

}
         