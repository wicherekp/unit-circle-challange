class Level3Engine {
    constructor(game) {
        this.game = game;
        this.lastEquation = null;
        this.ansFirst = null;
        this.ansSecond = null;
        this.hoveredPoint = null;
        this.mousePos = null;

        this.game.canvas.addEventListener('mouseleave', () => {
            this.mousePos = null;
            this.hoveredPoint = null;
            if (this.game.level === 3) this.render();
        });

        const values = [
            { latex: '0', numeric: 0 },
            { latex: '-\\frac{1}{2}', numeric: -0.5 },
            { latex: '\\frac{1}{2}', numeric: 0.5 },
            { latex: '-\\frac{\\sqrt{2}}{2}', numeric: -Math.sqrt(2) / 2 },
            { latex: '\\frac{\\sqrt{2}}{2}', numeric: Math.sqrt(2) / 2 },
            { latex: '-\\frac{\\sqrt{3}}{2}', numeric: -Math.sqrt(3) / 2 },
            { latex: '\\frac{\\sqrt{3}}{2}', numeric: Math.sqrt(3) / 2 },
            { latex: '-1', numeric: -1 },
            { latex: '1', numeric: 1 }
        ];

        const matches = (actual, expected) => Math.abs(actual - expected) < 1e-10;

        this.questionBank = [];
        values.forEach(value => {
            this.questionBank.push({
                label: `\\sin \\alpha = ${value.latex}`,
                solutions: this.game.points.filter(point => matches(point.y, value.numeric))
            });
            this.questionBank.push({
                label: `\\cos \\alpha = ${value.latex}`,
                solutions: this.game.points.filter(point => matches(point.x, value.numeric))
            });
        });
    }

    startNewTurn() {
        this.ansFirst = null;
        this.ansSecond = null;

        let equation;
        do {
            equation = this.questionBank[Math.floor(Math.random() * this.questionBank.length)];
        } while (this.questionBank.length > 1 && equation === this.lastEquation);

        this.lastEquation = equation;

        const qSpan = document.getElementById('target-question');
        if (qSpan) {
            qSpan.innerHTML = `\\( ${equation.label} \\)`;
            if (window.MathJax) MathJax.typesetPromise([qSpan]);
        }

        this.render();
    }

    handleClick(e) {
        const rect = this.game.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const hit = this.game.points.find(p => {
            const dist = Math.sqrt(
                (mouseX - this.game.toCanvasX(p.x)) ** 2 +
                (mouseY - this.game.toCanvasY(p.y)) ** 2
            );
            return dist < this.game.hitRadius;
        });

        if (!hit) return;

        const solutions = this.lastEquation ? this.lastEquation.solutions : [];

        if (solutions.length === 1) {
            this.ansFirst = hit;
            this.render();
            this.evaluateAnswer();
        } else if (solutions.length === 2) {
            if (this.ansFirst === null) {
                this.ansFirst = hit;
                this.render();
            } else if (hit === this.ansFirst) {
                this.ansFirst = null;
                this.render();
            } else {
                this.ansSecond = hit;
                this.render();
                this.evaluateAnswer();
            }
        }
    }

    evaluateAnswer() {
        if (!this.lastEquation) return;

        const solutions = this.lastEquation.solutions;
        const expectedCount = solutions.length;
        const selected = [this.ansFirst, this.ansSecond].filter(Boolean);
        const correctCount = selected.filter(point => solutions.includes(point)).length;
        const isFullyCorrect = correctCount === expectedCount;

        if (isFullyCorrect) {
            this.game.streak = Math.min(this.game.streak + 1, this.game.maxStreak);
        } else if (expectedCount === 2 && correctCount === 1) {
            this.game.streak = Math.max(0, this.game.streak - 5);
        } else {
            this.game.streak = 0;
        }

        this.game.updateProgressUI();

        const fb = document.getElementById('feedback');
        const imgName = isFullyCorrect ? 'tick2.svg' : 'cross2.svg';
        fb.innerHTML = `<img src="images/${imgName}" class="w-64 h-64 animate-pop" alt="feedback">`;
        fb.classList.remove('hidden');
        this.game.canvas.style.pointerEvents = 'none';

        setTimeout(() => {
            fb.classList.add('hidden');
            this.game.canvas.style.pointerEvents = 'auto';
            this.ansFirst = null;
            this.ansSecond = null;

            if (isFullyCorrect) {
                this.startNewTurn();
            } else {
                this.render();
            }
        }, isFullyCorrect ? 300 : 250);
    }

    handleMouseMove(e) {
        const rect = this.game.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const found = this.game.points.find(p => {
            const dist = Math.sqrt(
                (mouseX - this.game.toCanvasX(p.x)) ** 2 +
                (mouseY - this.game.toCanvasY(p.y)) ** 2
            );
            return dist < this.game.hitRadius;
        });

        this.hoveredPoint = found;
        this.mousePos = { x: mouseX, y: mouseY };
        this.game.canvas.style.cursor = found ? 'pointer' : 'default';
        this.render();
    }

    drawHelperForPoint(point, arcRadius) {
        if (!point) return;

        const game = this.game;
        const hX = game.toCanvasX(point.x);
        const hY = game.toCanvasY(point.y);
        const angle = Math.atan2(point.y, point.x);

        game.ctx.save();

        game.ctx.strokeStyle = 'var(--colF)';
        game.ctx.lineWidth = 2.5;
        game.ctx.setLineDash([5, 5]);
        game.ctx.beginPath();
        game.ctx.moveTo(game.centerX, game.centerY);
        game.ctx.lineTo(hX, hY);
        game.ctx.stroke();

        game.ctx.strokeStyle = '#94a3b8';
        game.ctx.setLineDash([2, 3]);
        game.ctx.beginPath();
        game.ctx.moveTo(hX, hY);
        game.ctx.lineTo(hX, game.centerY);
        game.ctx.stroke();

        // game.ctx.beginPath();
        // game.ctx.moveTo(hX, hY);
        // game.ctx.lineTo(game.centerX, hY);
        // game.ctx.stroke();

        game.ctx.setLineDash([]);
        game.ctx.strokeStyle = 'var(--colF)';
        game.ctx.beginPath();
        game.ctx.arc(hX, hY, 12, 0, Math.PI * 2);
        game.ctx.stroke();

        game.ctx.strokeStyle = 'var(--colF)';
        game.ctx.lineWidth = 2.5;
        game.ctx.beginPath();
        game.ctx.arc(game.centerX, game.centerY, arcRadius, 0, -angle, true);
        game.ctx.stroke();

        game.ctx.setLineDash([]);
        game.ctx.restore();
    }

    render() {
        const game = this.game;
        game.ctx.clearRect(0, 0, game.size, game.size);
        game.drawAxes();
        game.drawTicks();
        game.drawLabels();
        game.drawMainCircle();
        game.drawPoints();

        if (this.game.showTempTriangle) {
            if (this.ansFirst === null) {
                if (this.hoveredPoint) {
                    this.drawHelperForPoint(this.hoveredPoint, 24);
                }
            } else {
                this.drawHelperForPoint(this.ansFirst, 24);

                if (this.ansSecond !== null) {
                    this.drawHelperForPoint(this.ansSecond, 38);
                } else if (
                    this.lastEquation &&
                    this.lastEquation.solutions.length === 2 &&
                    this.hoveredPoint &&
                    this.hoveredPoint !== this.ansFirst
                ) {
                    this.drawHelperForPoint(this.hoveredPoint, 38);
                }
            }
        }

        if (this.hoveredPoint) {
            const hX = game.toCanvasX(this.hoveredPoint.x);
            const hY = game.toCanvasY(this.hoveredPoint.y);
            game.ctx.strokeStyle = 'var(--colF)';
            game.ctx.lineWidth = 1.5;
            game.ctx.beginPath();
            game.ctx.arc(hX, hY, 12, 0, Math.PI * 2);
            game.ctx.stroke();
        }

        if (this.lastEquation && this.lastEquation.solutions.length === 2 && this.ansFirst !== null) {
            const originX = game.toCanvasX(this.ansFirst.x);
            const originY = game.toCanvasY(this.ansFirst.y);
            let endX;
            let endY;

            if (this.ansSecond !== null) {
                endX = game.toCanvasX(this.ansSecond.x);
                endY = game.toCanvasY(this.ansSecond.y);
            } else if (this.mousePos !== null) {
                endX = this.mousePos.x;
                endY = this.mousePos.y;
            }

            if (endX !== undefined && endY !== undefined) {
                game.ctx.strokeStyle = 'var(--colF)';
                game.ctx.lineWidth = 2;
                game.ctx.setLineDash([5, 5]);
                game.ctx.beginPath();
                game.ctx.moveTo(originX, originY);
                game.ctx.lineTo(endX, endY);
                game.ctx.stroke();
                game.ctx.setLineDash([]);
            }
        }

        [this.ansFirst, this.ansSecond].forEach(answer => {
            if (!answer) return;

            const x = game.toCanvasX(answer.x);
            const y = game.toCanvasY(answer.y);

            game.ctx.fillStyle = 'var(--colF)';
            game.ctx.beginPath();
            game.ctx.arc(x, y, 9, 0, Math.PI * 2);
            game.ctx.fill();

            game.ctx.strokeStyle = 'var(--colF)';
            game.ctx.lineWidth = 2.5;
            game.ctx.beginPath();
            game.ctx.arc(x, y, 14, 0, Math.PI * 2);
            game.ctx.stroke();
        });
    }
}

window.Level3Engine = Level3Engine;
