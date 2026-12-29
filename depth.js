// Render a folded sheet in perspective. Only redraw when the scroll position changes.
function scrollScene() {
  const vista = $(".vista"),
    product = $("#product"),
    lab = $("#lab"),
    example = $("#example");
  const canvas = document.createElement("canvas");
  canvas.className = "flight";
  canvas.setAttribute("aria-hidden", "true");
  vista.append(canvas);
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, cos, PI } = Math;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const leaves = [...document.querySelectorAll(".lessons button")];
  leaves.forEach((b, i) => {
    const mark = document.createElement("span");
    mark.className = "solid shape" + i;
    mark.setAttribute("aria-hidden", "true");
    // Each lesson adds a level to the staircase.
    for (let n = 0; n <= i; n++) {
      const block = document.createElement("i");
      block.style.setProperty("--level", n);
      block.innerHTML = "<u></u><u></u><u></u><u></u><u></u><u></u>";
      mark.append(block);
    }
    b.append(mark);
  });
  function plane(w, h, t) {
    const mobile = w < 750;
    const size = Math.min(1.22, w / 1250) * (mobile ? 1.48 : 1);
    const path = (q) => [
      w * ((mobile ? 0.64 : 0.715) + 0.3 * q),
      h * ((mobile ? 0.63 : 0.69) + 0.22 * q - 0.046 * sin(q * 6.2)),
    ];
    const [cx, cy] = path(t);
    ctx.globalAlpha = clamp((0.97 - t) * 6);
    ctx.beginPath();
    for (let i = 42; i >= 0; i--) {
      const q = t - i * 0.006;
      const [x, y] = path(q);
      ctx.lineTo(x, y + sin(i / 9) * 8);
    }
    ctx.setLineDash([3, 6]);
    ctx.lineWidth = 1.45;
    ctx.strokeStyle = "#315aad99";
    ctx.stroke();
    ctx.setLineDash([]);
    const yaw = -0.43 + 0.68 * sin(5 * t),
      roll = 0.68 + 0.45 * sin(t * PI * 2),
      pitch = -0.27 + 0.46 * sin(5 * t);
    function project([x, y, z]) {
      const a = y * cos(roll) - z * sin(roll),
        b = y * sin(roll) + z * cos(roll);
      const c = x * cos(yaw) + b * sin(yaw),
        d = b * cos(yaw) - x * sin(yaw);
      const k = (430 / (430 - d)) * size * (1 + 0.28 * sin(t * PI));
      return [
        cx + k * (c * cos(pitch) - a * sin(pitch)),
        cy + k * (a * cos(pitch) + c * sin(pitch)),
        d,
      ];
    }
    const points = [
      [83, 0, 0],
      [-66, 0, -62],
      [-41, 0, -5],
      [-41, 32, 0],
      [-41, 0, 5],
      [-66, 0, 62],
    ].map(project);
    const colors = [
      ["#b5d2ff", "#416ee2"],
      ["#2346a2", "#142d72"],
      ["#284da5", "#426bd7"],
      ["#f6fbff", "#89afff"],
    ];
    const faces = colors.map((color, i) => ({
      color,
      verts: [points[0], points[i + 1], points[i + 2]],
    }));
    faces.sort(
      (a, b) => a.verts[1][2] + a.verts[2][2] - b.verts[1][2] - b.verts[2][2],
    );
    for (const { color, verts } of faces) {
      const g = ctx.createLinearGradient(
        ...verts[0].slice(0, 2),
        ...verts[1].slice(0, 2),
      );
      g.addColorStop(0, color[0]);
      g.addColorStop(1, color[1]);
      ctx.beginPath();
      for (const [x, y] of verts) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = "#3254a878";
      ctx.stroke();
    }
  }
  let frame = 0;
  function update() {
    frame = 0;
    const v = vista.getBoundingClientRect(),
      a = product.getBoundingClientRect(),
      l = lab.getBoundingClientRect();
    const calm = reduced.matches;
    const dpr = Math.min(2, devicePixelRatio);
    if (
      canvas.width !== Math.round(v.width * dpr) ||
      canvas.height !== Math.round(v.height * dpr)
    ) {
      canvas.width = Math.round(v.width * dpr);
      canvas.height = Math.round(v.height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, v.width, v.height);
    if (!calm && v.bottom > 0)
      plane(v.width, v.height, clamp(-v.top / v.height));
    const distance = (rect) =>
      Math.max(
        -1,
        Math.min(
          1,
          ((rect.top + rect.height * 0.5 - innerHeight * 0.5) / innerHeight) *
            1.65,
        ),
      );
    const tilt = calm ? 0 : distance(a);
    example.style.transform = `perspective(1100px) rotateX(${-tilt * 14}deg) rotateY(${tilt * 10}deg)`;
    example.style.setProperty("--fan", Math.abs(tilt));
    const turn = calm ? 0 : distance(l);
    leaves.forEach((el, i) => {
      el.style.setProperty("--angle", -36 + turn * (48 + i * 18) + "deg");
      el.style.setProperty(
        "--lift",
        (calm ? 0 : Math.max(0, turn) * (20 + i * 19)) + "px",
      );
    });
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  reduced.addEventListener("change", queue);
  new ResizeObserver(queue).observe(product);
  update();
}
