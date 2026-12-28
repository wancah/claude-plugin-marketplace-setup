// Model sheet: index.html?sheet (render(0) cast and poses, render(1) walk and run cycles, render(2) heads and rig)
(function () { const W = innerWidth, H = innerHeight, o = document.getElementById('o'); o.width = W; o.height = H; const c = o.getContext('2d'), { C, P, J, operate, walk, run } = CAST;
window.DUR = 3; window.render = t => { c.setTransform(1,0,0,1,0,0); c.fillStyle = '#f7a24a'; c.fillRect(0,0,W,H); let x, y;
  const at = (px, py, k, s, f) => { c.setTransform(k * s, 0, 0, -k * s, px, py); f(c); };
  if (t < 1) { const N = ['stand','tug','slump','me','salute','proud']; N.forEach((n, i) => at(110 + i * 150, 330, 165, 1, c => FIG.person(c, C.man, P[n])));
    [1.46, .98].forEach((h, i) => { at(1130 + i * 270, 330, 165, 1, c => FIG.tripod(c, h, [1,1,1], { cam: 1 })); at(1130 + i * 270 - .42 * 165, 330, 165, 1, c => FIG.person(c, C.man, operate(h, .42))); });
    at(1720,330,165,1,c=>FIG.tripod(c,.98,[1,1,1],{cam:1})); at(1720-.36*165,330,165,.64,c=>FIG.person(c,Object.assign({},C.tiny,{cap:-1}),operate(.98,.36,.64,{},C.tiny)));
    ['boy','boy2','song','tud','pony','bun','tiny'].forEach((n, i) => at(80 + i * 105, 660, 175, C[n].s, c => FIG.person(c, C[n], P.stand)));
    ['d1','d2','d3','d4','d5'].forEach((n, i) => at(890 + i * 215, 660, 175, .82, c => FIG.person(c, C[['pony','boy2','song','boy','tud'][i]], P[n])));
    J.forEach((p, i) => at(100 + i * 190, 1000, 175, .82, c => FIG.person(c, C[['boy2','pony','song','tud','boy'][i]], p)));
    ['fstand','fshy','fclap','fopen','fcrouch'].forEach((n, i) => at(1090 + i * 175, 1010, 165, 1, c => FIG.person(c, C.man, P[n])));
  } else if (t < 2) { for (let i = 0; i < 9; i++) { at(110 + i * 210, 330, 165, 1, c => FIG.person(c, C.man, walk(i / 4, .64))); at(110 + i * 210, 660, 175, .82, c => FIG.person(c, C.pony, run(i / 4, 1.5))); at(110 + i * 210, 1000, 200, .8, c => FIG.person(c, C.tud, walk(i / 4, .64))); }
  } else { ['man','tiny','tud','pony','song','bun','boy'].forEach((n, i) => at(150 + i * 270, 1150, 640, .8, c => FIG.person(c, C[n], P.stand))); at(1500, 480, 1300, 1, c => FIG.dslr(c)); }
}; window.READY = true; })();
