// game.js — snakes that wander after being drawn
(function(){
	const canvas = document.getElementById('canvas');
	const ctx = canvas.getContext('2d');
	const clearBtn = document.getElementById('clearBtn');
	const undoBtn = document.getElementById('undoBtn');

	let DPR = Math.max(1, window.devicePixelRatio || 1);
	function resize(){
		DPR = Math.max(1, window.devicePixelRatio || 1);
		canvas.width = Math.floor(window.innerWidth * DPR);
		canvas.height = Math.floor(window.innerHeight * DPR);
		canvas.style.width = window.innerWidth + 'px';
		canvas.style.height = window.innerHeight + 'px';
		ctx.setTransform(DPR,0,0,DPR,0,0);
	}
	window.addEventListener('resize', resize);
	resize();

	// Input
	let drawing = null;
	function pos(e){ const r = canvas.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; }
	canvas.addEventListener('pointerdown', e=>{ canvas.setPointerCapture(e.pointerId); drawing = [pos(e)]; });
	canvas.addEventListener('pointermove', e=>{ if(!drawing) return; const p = pos(e); const last = drawing[drawing.length-1]; const dx = p.x-last.x, dy = p.y-last.y; if(dx*dx+dy*dy>4) drawing.push(p); });
	canvas.addEventListener('pointerup', e=>{ if(!drawing) return; const path = drawing; drawing = null; createWanderingSnake(path); });
	canvas.addEventListener('pointercancel', ()=>{ drawing = null; });

	// Helpers
	function pathLength(path){ let s=0; for(let i=1;i<path.length;i++) s+=Math.hypot(path[i].x-path[i-1].x, path[i].y-path[i-1].y); return s; }
	function sample(path, d){ if(path.length===0) return null; if(d<=0) return path[0]; let acc=0; for(let i=1;i<path.length;i++){ const a = path[i-1], b = path[i]; const seg = Math.hypot(b.x-a.x, b.y-a.y); if(acc + seg >= d){ const t = (d-acc)/seg; return {x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t}; } acc += seg; } return path[path.length-1]; }

	// Snakes array: each snake has segments[], dir, speed, color, baby, spacing
	const snakes = [];

	function createWanderingSnake(path){ if(!path || path.length<2) return; const L = pathLength(path); const isBaby = L < 120; const color = isBaby? '#ff6b6b' : '#6be87a'; const accent = isBaby? '#c74444' : '#4bb34f';
		// determine initial head position and direction from last segment
		const head = path[path.length-1]; const prev = path[path.length-2] || path[path.length-1]; const dir = Math.atan2(head.y-prev.y, head.x-prev.x);
		// create segments by sampling backwards along path
		const spacing = isBaby? 8 : 12; const bodyLen = isBaby? Math.max(40, L*0.7) : Math.max(120, L*0.9); const count = Math.max(6, Math.floor(bodyLen/spacing));
		const segments = [];
		for(let i=0;i<count;i++){ const d = Math.max(0, L - i*spacing); const p = sample(path, d); segments.push({x: p.x, y: p.y}); }
		snakes.push({ segments, dir, speed: isBaby? 30 + L*0.05 : 70 + L*0.04, color, accent, isBaby, spacing, wander: Math.random()*2*Math.PI, wobble: isBaby?2:4 }); }

	clearBtn.addEventListener('click', ()=>snakes.length = 0);
	undoBtn.addEventListener('click', ()=>snakes.pop());

	// Update and draw
	let lastTime = performance.now();
	function update(now){ const dt = Math.min(0.05, (now - lastTime)/1000); lastTime = now; ctx.clearRect(0,0,canvas.width,canvas.height);
		// preview current drawing
		if(drawing && drawing.length>0){ ctx.lineWidth = 6; ctx.lineCap='round'; ctx.strokeStyle='rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.moveTo(drawing[0].x,drawing[0].y); for(let i=1;i<drawing.length;i++) ctx.lineTo(drawing[i].x,drawing[i].y); ctx.stroke(); }

		// update snakes
		for(const s of snakes){
			// head update with wandering steering
			const head = s.segments[0]; s.wander += (Math.random()-0.5) * 2.0 * dt; // random small turn
			s.dir += Math.sin(s.wander) * 0.3 * dt; // wobble added to direction
			// move head
			head.x += Math.cos(s.dir) * s.speed * dt;
			head.y += Math.sin(s.dir) * s.speed * dt;
			// wrap around edges for continuous motion
			const w = canvas.width / DPR, h = canvas.height / DPR;
			if(head.x < 0) head.x += w; if(head.x > w) head.x -= w; if(head.y < 0) head.y += h; if(head.y > h) head.y -= h;
			// each segment follows the previous with fixed spacing
			for(let i=1;i<s.segments.length;i++){
				const prev = s.segments[i-1]; const cur = s.segments[i]; const dx = prev.x - cur.x, dy = prev.y - cur.y; const dist = Math.hypot(dx,dy) || 0.0001; const target = s.spacing; const t = (dist - target) / dist; // move towards desired distance
				// apply a fraction to smooth
				cur.x += dx * 0.6 * t; cur.y += dy * 0.6 * t;
			}
			// draw snake: tapered circles
			for(let i=0;i<s.segments.length;i++){
				const p = s.segments[i]; const t = 1 - i / s.segments.length; const size = (s.isBaby?8:18) * (0.3 + 0.7 * t);
				ctx.beginPath(); ctx.fillStyle = s.color; ctx.globalAlpha = 0.95 * (0.4 + 0.6 * t); ctx.arc(p.x, p.y, size*0.5, 0, Math.PI*2); ctx.fill(); ctx.globalAlpha = 1;
			}
			// head details: eyes and tongue
			const hp = s.segments[0]; const nx = Math.cos(s.dir), ny = Math.sin(s.dir);
			// white outer + color inner
			ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(hp.x, hp.y, s.isBaby?5:8, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.fillStyle = s.color; ctx.arc(hp.x, hp.y, s.isBaby?4.2:7, 0, Math.PI*2); ctx.fill();
			// eyes
			const ex = -ny, ey = nx; const eyeOffset = s.isBaby?3.5:5;
			ctx.fillStyle = '#050505'; ctx.beginPath(); ctx.arc(hp.x + ex*eyeOffset + nx*2, hp.y + ey*eyeOffset + ny*2, s.isBaby?1.2:1.8, 0, Math.PI*2); ctx.fill();
			ctx.beginPath(); ctx.arc(hp.x - ex*eyeOffset + nx*2, hp.y - ey*eyeOffset + ny*2, s.isBaby?1.2:1.8, 0, Math.PI*2); ctx.fill();
			// tongue
			ctx.beginPath(); ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = s.isBaby?1:1.6; ctx.moveTo(hp.x - nx*3, hp.y - ny*3); ctx.lineTo(hp.x - nx*10 - ex*4, hp.y - ny*10 - ey*4); ctx.stroke();
		}

		requestAnimationFrame(update);
	}
	requestAnimationFrame(update);

	// prevent touch scroll when drawing
	document.body.addEventListener('touchmove', e=>{ if(e.target === canvas) e.preventDefault(); }, {passive:false});

})();
