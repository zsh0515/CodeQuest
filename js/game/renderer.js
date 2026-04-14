/**
 * Canvas 渲染器
 */

class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.cellSize = 64;
        this.offsetX = 0;
        this.offsetY = 0;

        // 颜色主题
        this.colors = {
            bg:         '#1a1a2e',
            wall:       '#4a4e69',
            wallTop:    '#6b7094',
            floor:      '#22223b',
            floorGrid:  '#2a2a44',
            player:     '#e94560',
            playerEye:  '#ffffff',
            goal:       '#00e676',
            goalGlow:   '#00c853',
            button:     '#ffd600',
            buttonOff:  '#757575',
            door:       '#ff6d00',
            doorOpen:   '#4caf50',
            key:        '#ffd600',
            teleporter: '#aa00ff',
            text:       '#e0e0e0',
        };
    }

    // 设置地图偏移（居中显示）
    centerMap(gridW, gridH) {
        const mapW = gridW * this.cellSize;
        const mapH = gridH * this.cellSize;
        this.offsetX = Math.floor((this.canvas.width - mapW) / 2);
        this.offsetY = Math.floor((this.canvas.height - mapH) / 2);
    }

    clear() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // 绘制网格地图
    drawGrid(grid, mechanisms) {
        const cs = this.cellSize;
        const ox = this.offsetX, oy = this.offsetY;

        for (let y = 0; y < grid.length; y++) {
            for (let x = 0; x < grid[y].length; x++) {
                const px = ox + x * cs, py = oy + y * cs;
                const cell = grid[y][x];

                if (cell === 1) {
                    // 墙壁（3D 效果）
                    this.ctx.fillStyle = this.colors.wall;
                    this.ctx.fillRect(px, py, cs, cs);
                    this.ctx.fillStyle = this.colors.wallTop;
                    this.ctx.fillRect(px, py, cs, cs * 0.3);
                    // 边框
                    this.ctx.strokeStyle = '#2d2f4e';
                    this.ctx.lineWidth = 1;
                    this.ctx.strokeRect(px + 0.5, py + 0.5, cs - 1, cs - 1);
                } else {
                    // 地板
                    this.ctx.fillStyle = this.colors.floor;
                    this.ctx.fillRect(px, py, cs, cs);
                    this.ctx.strokeStyle = this.colors.floorGrid;
                    this.ctx.lineWidth = 0.5;
                    this.ctx.strokeRect(px + 0.5, py + 0.5, cs - 1, cs - 1);
                }
            }
        }

        // 绘制机关
        if (mechanisms) {
            for (const m of mechanisms.getAll()) {
                this.drawMechanism(m);
            }
        }
    }

    // 绘制机关
    drawMechanism(m) {
        const cs = this.cellSize;
        const px = this.offsetX + m.x * cs, py = this.offsetY + m.y * cs;
        const pad = cs * 0.15;

        switch (m.type) {
            case 'button':
                this.ctx.fillStyle = m.active ? this.colors.button : this.colors.buttonOff;
                this._roundRect(px + pad, py + pad, cs - pad * 2, cs - pad * 2, 6);
                // 图标
                this.ctx.fillStyle = '#333';
                this.ctx.font = `bold ${cs * 0.35}px monospace`;
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('⚡', px + cs / 2, py + cs / 2);
                break;

            case 'door':
                if (m.active) {
                    // 开门 - 半透明
                    this.ctx.fillStyle = this.colors.doorOpen + '44';
                    this._roundRect(px + 2, py + 2, cs - 4, cs - 4, 4);
                    this.ctx.strokeStyle = this.colors.doorOpen;
                    this.ctx.lineWidth = 2;
                    this.ctx.setLineDash([4, 4]);
                    this._strokeRoundRect(px + 2, py + 2, cs - 4, cs - 4, 4);
                    this.ctx.setLineDash([]);
                } else {
                    // 关门
                    this.ctx.fillStyle = this.colors.door;
                    this._roundRect(px + 4, py + 4, cs - 8, cs - 8, 4);
                    this.ctx.fillStyle = '#cc5500';
                    this.ctx.fillRect(px + cs * 0.6, py + cs * 0.45, 4, cs * 0.2);
                }
                break;

            case 'key':
                this.ctx.fillStyle = this.colors.key;
                this.ctx.beginPath();
                this.ctx.arc(px + cs / 2, py + cs * 0.4, cs * 0.15, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.fillRect(px + cs / 2 - 3, py + cs * 0.5, 6, cs * 0.3);
                break;

            case 'teleporter':
                const glow = this.colors.teleporter;
                this.ctx.fillStyle = glow + '33';
                this.ctx.beginPath();
                this.ctx.arc(px + cs / 2, py + cs / 2, cs * 0.4, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.strokeStyle = glow;
                this.ctx.lineWidth = 3;
                this.ctx.beginPath();
                this.ctx.arc(px + cs / 2, py + cs / 2, cs * 0.3, 0, Math.PI * 2);
                this.ctx.stroke();
                break;
        }
    }

    // 绘制终点
    drawGoal(x, y, time) {
        const cs = this.cellSize;
        const px = this.offsetX + x * cs, py = this.offsetY + y * cs;
        const pulse = 0.8 + Math.sin(time * 3) * 0.2;

        // 发光
        const grad = this.ctx.createRadialGradient(
            px + cs / 2, py + cs / 2, cs * 0.1,
            px + cs / 2, py + cs / 2, cs * 0.45 * pulse
        );
        grad.addColorStop(0, this.colors.goalGlow + 'aa');
        grad.addColorStop(1, this.colors.goalGlow + '00');
        this.ctx.fillStyle = grad;
        this.ctx.fillRect(px, py, cs, cs);

        // 旗帜图标
        this.ctx.fillStyle = this.colors.goal;
        this.ctx.font = `${cs * 0.5}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('🚩', px + cs / 2, py + cs / 2);
    }

    // 绘制玩家（机器人）
    drawPlayer(player, time) {
        const cs = this.cellSize;
        const pos = player.getRenderPos();
        const px = this.offsetX + pos.x * cs, py = this.offsetY + pos.y * cs;
        const pad = cs * 0.1;
        const bounce = Math.sin(time * 4) * 2;

        // 身体
        this.ctx.fillStyle = this.colors.player;
        this._roundRect(px + pad, py + pad - bounce, cs - pad * 2, cs - pad * 2, 10);

        // 眼睛（根据方向偏移）
        const dirOff = player.getDirOffset(player.dir);
        const eyeX = px + cs / 2 + dirOff.dx * cs * 0.12;
        const eyeY = py + cs * 0.38 + dirOff.dy * cs * 0.08 - bounce;

        this.ctx.fillStyle = this.colors.playerEye;
        this.ctx.beginPath();
        this.ctx.arc(eyeX - cs * 0.1, eyeY, cs * 0.07, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.arc(eyeX + cs * 0.1, eyeY, cs * 0.07, 0, Math.PI * 2);
        this.ctx.fill();

        // 瞳孔
        this.ctx.fillStyle = '#333';
        this.ctx.beginPath();
        this.ctx.arc(eyeX - cs * 0.1 + dirOff.dx * 2, eyeY + dirOff.dy * 2, cs * 0.035, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.arc(eyeX + cs * 0.1 + dirOff.dx * 2, eyeY + dirOff.dy * 2, cs * 0.035, 0, Math.PI * 2);
        this.ctx.fill();
    }

    // 绘制机关标签
    drawLabels(mechanisms) {
        const cs = this.cellSize;
        this.ctx.font = `bold ${Math.max(10, cs * 0.18)}px monospace`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'bottom';
        this.ctx.fillStyle = '#888';

        for (const m of mechanisms.getAll()) {
            if (m.id) {
                const px = this.offsetX + m.x * cs + cs / 2;
                const py = this.offsetY + m.y * cs - 2;
                this.ctx.fillText(m.id, px, py);
            }
        }
    }

    _roundRect(x, y, w, h, r) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + r, y);
        this.ctx.lineTo(x + w - r, y);
        this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        this.ctx.lineTo(x + w, y + h - r);
        this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        this.ctx.lineTo(x + r, y + h);
        this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        this.ctx.lineTo(x, y + r);
        this.ctx.quadraticCurveTo(x, y, x + r, y);
        this.ctx.closePath();
        this.ctx.fill();
    }

    _strokeRoundRect(x, y, w, h, r) {
        this.ctx.beginPath();
        this.ctx.moveTo(x + r, y);
        this.ctx.lineTo(x + w - r, y);
        this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        this.ctx.lineTo(x + w, y + h - r);
        this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        this.ctx.lineTo(x + r, y + h);
        this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        this.ctx.lineTo(x, y + r);
        this.ctx.quadraticCurveTo(x, y, x + r, y);
        this.ctx.closePath();
        this.ctx.stroke();
    }
}
