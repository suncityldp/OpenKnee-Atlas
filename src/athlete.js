// Independent, metre-scale sports figure. +X is the athlete's left, +Z is forward.
function createAthlete(canvas) {
  const T = THREE,
    DEG = Math.PI / 180,
    TAU = 2 * Math.PI;
  const { sin, cos, max, min } = Math;
  const clamp = (x, a, b) => min(b, max(a, x));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 18);
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setClearColor(0, 0);
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.04 });
  const ink = 0x10233a,
    night = 0x071321,
    graphite = 0x253f57,
    ocean = 0x0b595f,
    teal = 0x078d90,
    sea = 0x16b7b4,
    mint = 0x76f4db,
    ice = 0xe2f5f4,
    silver = 0x91b6c6,
    flame = 0xff6927,
    gold = 0xffb52d,
    skin = 0xb76d48,
    warm = 0xc88059,
    shade = 0x773e2c,
    hair = 0x191b23;
  const hipToKnee = 0.442,
    kneeToAnkle = 0.426;
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  const body = group(scene),
    torso = group(body),
    pelvis = group(body);
  const winter = [],
    track = [];
  function outfit(parent, ski) {
    const g = group(parent);
    (ski ? winter : track).push(g);
    return g;
  }

  // Bake contour sections, seam strips and small details into one mesh per moving segment.
  function build(node, design) {
    const pos = [],
      colors = [],
      index = [];
    let color;
    function vertex(x, y, z, k = 1) {
      pos.push(x, y, z);
      colors.push(color.r * k, color.g * k, color.b * k);
    }
    function grid(m, n, draw) {
      const start = pos.length / 3;
      for (let j = 0; j <= n; j++) {
        for (let i = 0; i <= m; i++) {
          draw(i / m, j / n, j);
          if (i < m && j < n) {
            const a = start + i + j * (m + 1),
              b = a + m + 1;
            index.push(a, b, a + 1, a + 1, b, b + 1);
          }
        }
      }
    }
    // Sections are [height, half-width, half-depth, forward offset, lateral offset].
    function cut(c, sections, arc = 0, span = TAU, steps = 24) {
      color = new T.Color(c);
      grid(steps, sections.length - 1, (u, v, j) => {
        const [y, w, d, z = 0, x = 0] = sections[j],
          a = u * span + arc;
        vertex(x + w * cos(a), y, z + d * sin(a), 0.87 + 0.13 * v);
      });
    }
    function oval(c, x, y, z, w, h, d, tilt = 0) {
      color = new T.Color(c);
      grid(16, 10, (u, v) => {
        const a = u * TAU,
          b = (v - 0.5) * Math.PI;
        const dy = h * sin(b),
          dz = d * cos(b) * sin(a);
        vertex(
          x + w * cos(b) * cos(a),
          y + dy * cos(tilt) - dz * sin(tilt),
          z + dz * cos(tilt) + dy * sin(tilt)
        );
      });
    }
    function band(c, y, h, w, d, z = 0, x = 0) {
      cut(c, [
        [y - h / 2, w, d, z, x],
        [y + h / 2, w, d, z, x],
      ]);
    }
    function line(c, r, ...points) {
      color = new T.Color(c);
      const p = points.map((v) => new T.Vector3(...v));
      const first = p[1].clone().sub(p[0]).normalize();
      const axis = Math.abs(first.x) < 0.8 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1);
      const dirs = p.map((pt, i) => {
        const along = p[min(i + 1, p.length - 1)]
          .clone()
          .sub(p[max(i - 1, 0)])
          .normalize();
        const a = new T.Vector3().crossVectors(axis, along).normalize();
        return [a, new T.Vector3().crossVectors(a, along)];
      });
      grid(7, p.length - 1, (u, v, j) => {
        const [a, b] = dirs[j],
          pt = p[j]
            .clone()
            .addScaledVector(a, r * cos(TAU * u))
            .addScaledVector(b, r * sin(TAU * u));
        vertex(pt.x, pt.y, pt.z);
      });
    }
    design(cut, oval, line, band);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    node.add(new T.Mesh(geo, cloth));
  }

  build(pelvis, (cut, oval, line, band) => {
    cut(ink, [
      [-0.11, 0, 0, -0.019],
      [-0.091, 0.074, 0.073, -0.02],
      [-0.066, 0.151, 0.105, -0.02],
      [-0.018, 0.174, 0.124, -0.016],
      [0.032, 0.165, 0.119, -0.014],
      [0.091, 0.142, 0.102],
      [0.1, 0, 0],
    ]);
    band(night, 0.067, 0.024, 0.154, 0.111);
    cut(ink, [
      [-0.094, 0.069, 0.052, -0.041],
      [-0.068, 0.146, 0.093, -0.036],
      [-0.036, 0.175, 0.12, -0.024],
      [0.004, 0.175, 0.128, -0.017],
      [0.044, 0.169, 0.125, -0.006],
      [0.067, 0.158, 0.118, -0.006],
      [0.083, 0.134, 0.105, -0.004],
    ]);
    band(night, 0.056, 0.029, 0.166, 0.124, -0.005);
    line(teal, 0.003, [-0.067, 0.052, -0.119], [0, 0.052, -0.132], [0.067, 0.052, -0.119]);
  });
  build(torso, (cut, oval, line, band) => {
    // Tapered running jersey, folded hem, side gussets and raglan shoulder yoke.
    const profile = [
      [0.056, 0.16, 0.115, -0.008],
      [0.074, 0.164, 0.119, -0.008],
      [0.1, 0.152, 0.114, -0.004],
      [0.128, 0.148, 0.113],
      [0.146, 0.151, 0.112],
      [0.19, 0.141, 0.103],
      [0.25, 0.146, 0.108, 0.003],
      [0.306, 0.161, 0.12, 0.006],
      [0.37, 0.182, 0.126, 0.009],
      [0.416, 0.197, 0.115, 0.007],
      [0.453, 0.204, 0.098, 0.001],
      [0.475, 0.176, 0.082, -0.004],
      [0.493, 0.112, 0.07],
      [0.51, 0.064, 0.055],
    ];
    cut(teal, profile);
    band(ocean, 0.061, 0.014, 0.162, 0.117, -0.008);
    // Reflective back panel and lower vent seams.
    cut(
      ocean,
      [
        [0.305, 0.17, 0.118, 0.005],
        [0.385, 0.191, 0.132, 0.008],
        [0.42, 0.201, 0.118, 0.007],
      ],
      3.82,
      1.78,
      16
    );
    for (const s of [-1, 1]) {
      line(ice, 0.004, [0, 0.346, -0.12], [s * 0.064, 0.377, -0.116], [s * 0.137, 0.397, -0.081]);
      line(sea, 0.003, [0, 0.331, -0.119], [s * 0.064, 0.362, -0.115], [s * 0.132, 0.382, -0.086]);
    }
    for (const s of [-1, 1]) {
      const side = s === 1 ? 0 : Math.PI;
      const strip = profile.slice(0, 10).map(([y, w, d, z]) => [y, w + 0.002, d + 0.002, z]);
      cut(ocean, strip, side - 0.42, 0.84, 7);
      cut(sea, strip, side + s * 0.31 - 0.035, 0.07, 2);
      line(mint, 0.003, [s * 0.065, 0.492, 0.044], [s * 0.117, 0.453, 0.084], [s * 0.157, 0.411, 0.08]);
      line(ocean, 0.004, [s * 0.066, 0.485, -0.05], [s * 0.147, 0.405, -0.084], [s * 0.16, 0.345, -0.058]);
    }
    cut(
      ice,
      [
        [0.396, 0.192, 0.124, 0.007],
        [0.428, 0.202, 0.113, 0.005],
      ],
      0.66,
      1.82,
      18
    );
    cut(
      sea,
      [
        [0.374, 0.19, 0.129, 0.007],
        [0.387, 0.192, 0.126, 0.008],
      ],
      0.66,
      1.82,
      18
    );
    line(ink, 0.004, [0, 0.336, 0.133], [0, 0.405, 0.127], [0, 0.465, 0.095], [0, 0.498, 0.07]);
    line(gold, 0.005, [0, 0.463, 0.097], [0, 0.493, 0.076]);
    cut(skin, [
      [0.468, 0.072, 0.062],
      [0.518, 0.056, 0.06, 0.008],
      [0.566, 0.054, 0.06, 0.017],
      [0.623, 0.062, 0.065, 0.027],
    ]);
    cut(ink, [
      [0.482, 0.085, 0.08],
      [0.5, 0.077, 0.074, 0.005],
      [0.509, 0.063, 0.064, 0.009],
    ]);
    band(mint, 0.505, 0.006, 0.07, 0.071, 0.006);
  });
  build(outfit(torso, true), (cut, oval, line) => {
    oval(ocean, 0, 0.426, -0.093, 0.155, 0.102, 0.056);
    cut(ink, [
      [0.475, 0.093, 0.084],
      [0.525, 0.078, 0.076, 0.008],
      [0.568, 0.069, 0.066, 0.015],
    ]);
    cut(flame, [
      [0.528, 0.079, 0.077, 0.008],
      [0.541, 0.076, 0.074, 0.009],
    ]);
    for (const s of [-1, 1]) {
      line(ink, 0.006, [s * 0.1, 0.181, 0.081], [s * 0.114, 0.27, 0.077]);
      line(gold, 0.004, [s * 0.107, 0.24, 0.085], [s * 0.111, 0.264, 0.082]);
    }
  });
  const head = group(torso, 0, 0.55, 0.016);
  build(head, (cut, oval, line) => {
    // Mandible, cheeks and brow. The neck extends behind the jaw when looking up.
    cut(warm, [
      [0.004, 0.015, 0.023, 0.064],
      [0.01, 0.036, 0.04, 0.053],
      [0.026, 0.053, 0.062, 0.034],
      [0.044, 0.066, 0.077, 0.018],
      [0.075, 0.074, 0.091, 0.009],
      [0.094, 0.078, 0.092, 0.008],
      [0.126, 0.078, 0.095, 0.002],
      [0.16, 0.08, 0.093, -0.002],
      [0.195, 0.07, 0.072, -0.009],
      [0.218, 0.045, 0.055, -0.012],
      [0.227, 0, 0],
    ]);
    cut(
      skin,
      [
        [0.057, 0.007, 0.003, 0.099],
        [0.063, 0.014, 0.012, 0.104],
        [0.071, 0.011, 0.015, 0.104],
        [0.108, 0.007, 0.006, 0.094],
      ],
      0,
      TAU,
      10
    );
    line(shade, 0.0028, [-0.017, 0.042, 0.094], [0, 0.041, 0.098], [0.017, 0.042, 0.094]);
    for (const s of [-1, 1]) {
      oval(skin, s * 0.075, 0.077, 0.001, 0.012, 0.025, 0.015);
      oval(shade, s * 0.083, 0.079, 0.002, 0.005, 0.015, 0.009);
      oval(hair, s * 0.068, 0.11, -0.024, 0.012, 0.046, 0.045);
      oval(night, s * 0.035, 0.097, 0.089, 0.04, 0.022, 0.018, 0.2);
      line(ink, 0.006, [s * 0.06, 0.107, 0.089], [s * 0.077, 0.103, 0.04], [s * 0.08, 0.099, -0.007]);
      line(sea, 0.0025, [s * 0.016, 0.107, 0.103], [s * 0.045, 0.109, 0.104], [s * 0.064, 0.105, 0.097]);
    }
    line(night, 0.005, [-0.018, 0.101, 0.106], [0, 0.104, 0.104], [0.018, 0.101, 0.106]);
    oval(hair, 0, 0.126, -0.035, 0.084, 0.104, 0.075);
  });
  build(outfit(head, false), (cut, oval, line) => {
    cut(ink, [
      [0.126, 0.085, 0.108, -0.005],
      [0.163, 0.087, 0.105, -0.006],
      [0.195, 0.074, 0.091, -0.009],
      [0.213, 0.058, 0.072, -0.01],
      [0.227, 0.03, 0.04, -0.01],
      [0.232, 0, 0],
    ]);
    oval(teal, 0, 0.124, 0.089, 0.084, 0.008, 0.072, 0.1);
    cut(sea, [
      [0.125, 0.086, 0.109, -0.005],
      [0.134, 0.087, 0.109, -0.005],
    ]);
    line(ice, 0.003, [0, 0.133, 0.105], [0, 0.172, 0.096], [0, 0.206, 0.073], [0, 0.232, -0.008]);
  });
  build(outfit(head, true), (cut, oval, line) => {
    cut(ice, [
      [0.102, 0.099, 0.107, -0.016],
      [0.143, 0.103, 0.127, -0.006],
      [0.187, 0.098, 0.117, -0.009],
      [0.222, 0.076, 0.091, -0.012],
      [0.242, 0.041, 0.055, -0.015],
      [0.249, 0, 0],
    ]);
    cut(ink, [
      [0.098, 0.102, 0.116, -0.014],
      [0.129, 0.105, 0.129, -0.009],
    ]);
    for (const s of [-1, 1]) {
      oval(ink, s * 0.086, 0.074, -0.011, 0.018, 0.045, 0.039);
      line(night, 0.006, [s * 0.09, 0.074, 0], [s * 0.057, 0.017, 0.036], [0, 0.004, 0.061]);
      line(ocean, 0.005, [s * 0.049, 0.209, 0.052], [s * 0.051, 0.232, -0.01], [s * 0.049, 0.209, -0.081]);
    }
    oval(ink, 0, 0.096, 0.085, 0.104, 0.049, 0.042);
    oval(flame, 0, 0.096, 0.091, 0.097, 0.04, 0.043);
    oval(gold, 0, 0.1, 0.102, 0.089, 0.029, 0.034);
    line(ice, 0.003, [-0.07, 0.112, 0.121], [0, 0.124, 0.125], [0.068, 0.111, 0.12]);
  });

  const legs = [],
    arms = [];
  for (const s of [1, -1]) {
    const hip = group(body),
      thigh = group(hip),
      knee = group(thigh, 0, -hipToKnee),
      ankle = group(knee, 0, -kneeToAnkle);
    const leg = { s, hip, thigh, knee, ankle };
    legs.push(leg);
    const outer = s > 0 ? 0 : Math.PI,
      stripe = s > 0 ? flame : sea,
      trim = s > 0 ? gold : mint;
    build(thigh, (cut, oval, line, band) => {
      const quad = [
        [-0.453, 0.055, 0.054],
        [-0.397, 0.064, 0.07, 0.006],
        [-0.361, 0.07, 0.079, 0.007],
        [-0.285, 0.074, 0.086, 0.006],
        [-0.212, 0.083, 0.094, 0.003],
        [-0.125, 0.089, 0.098, -0.004],
        [-0.037, 0.089, 0.1, -0.01],
      ];
      cut(graphite, quad);
      cut(
        ink,
        quad.map(([y, w, d, z]) => [y, w + 0.0015, d + 0.0015, z]),
        outer - 0.54,
        1.08,
        9
      );
      const shorts = [
        [-0.286, 0.077, 0.092, 0.005],
        [-0.26, 0.081, 0.096, 0.006],
        [-0.193, 0.087, 0.103, 0.003],
        [-0.142, 0.091, 0.104, 0.002],
        [-0.104, 0.094, 0.103, -0.003],
        [-0.046, 0.098, 0.107, -0.01],
        [0.012, 0.094, 0.103, -0.012],
        [0.045, 0.074, 0.081, -0.012],
        [0.068, 0.047, 0.049, -0.012],
        [0.074, 0, 0, -0.012],
      ];
      cut(ink, shorts);
      cut(
        stripe,
        shorts.map(([y, w, d, z]) => [y, w + 0.002, d + 0.002, z]),
        outer - 0.19,
        0.38,
        6
      );
      cut(
        trim,
        shorts.map(([y, w, d, z]) => [y, w + 0.003, d + 0.003, z]),
        outer + 0.09,
        0.06,
        3
      );
      cut(night, [
        [-0.29, 0.072, 0.085, 0.005],
        [-0.289, 0.08, 0.094, 0.005],
        [-0.28, 0.08, 0.094, 0.005],
      ]);
      cut(
        stripe,
        [
          [-0.289, 0.081, 0.095, 0.005],
          [-0.28, 0.081, 0.095, 0.005],
        ],
        outer - 1.05,
        2.1,
        14
      );
      line(
        silver,
        0.002,
        [s * 0.067, -0.39, 0.007],
        [s * 0.073, -0.358, 0.011],
        [s * 0.077, -0.302, 0.012]
      );
    });
    build(knee, (cut, oval, line, band) => {
      oval(ink, 0, 0, 0, 0.064, 0.067, 0.07);
      oval(graphite, 0, -0.005, 0.051, 0.047, 0.049, 0.026);
      const calf = [
        [-0.432, 0.036, 0.046],
        [-0.37, 0.034, 0.046, -0.003],
        [-0.29, 0.039, 0.052, -0.006],
        [-0.221, 0.05, 0.063, -0.012],
        [-0.164, 0.06, 0.074, -0.016],
        [-0.118, 0.064, 0.076, -0.014],
        [-0.078, 0.061, 0.067, -0.008],
        [-0.041, 0.056, 0.063],
        [0.004, 0.058, 0.063],
      ];
      cut(graphite, calf);
      cut(
        ink,
        calf.map(([y, w, d, z]) => [y, w + 0.002, d + 0.002, z]),
        outer - 0.64,
        1.28,
        9
      );
      line(
        teal,
        0.003,
        [s * 0.039, -0.32, 0.002],
        [s * 0.061, -0.17, 0.009],
        [s * 0.064, -0.113, 0.005],
        [s * 0.06, -0.072, 0.005]
      );
      band(ink, -0.072, 0.028, 0.064, 0.07, -0.006);
      band(stripe, -0.08, 0.008, 0.065, 0.071, -0.006);
    });
    build(outfit(knee, false), (cut, oval, line, band) => {
      cut(ice, [
        [-0.441, 0.038, 0.049],
        [-0.383, 0.037, 0.049, -0.004],
        [-0.328, 0.039, 0.051, -0.004],
      ]);
      band(teal, -0.342, 0.009, 0.04, 0.052, -0.004);
      band(ink, -0.356, 0.005, 0.04, 0.052, -0.004);
    });
    const sneaker = outfit(ankle, false);
    build(sneaker, (cut, oval, line) => {
      // A lifted toe, separate rubber outsole, heel cup and crossed laces.
      cut(night, [
        [-0.098, 0, 0, 0.052],
        [-0.096, 0.048, 0.117, 0.05],
        [-0.09, 0.055, 0.139, 0.065],
        [-0.081, 0.058, 0.145, 0.068],
      ]);
      cut(ice, [
        [-0.09, 0.054, 0.135, 0.065],
        [-0.082, 0.058, 0.146, 0.068],
        [-0.069, 0.059, 0.151, 0.072],
        [-0.058, 0.057, 0.147, 0.073],
        [-0.052, 0.055, 0.14, 0.071],
      ]);
      cut(sea, [
        [-0.067, 0.057, 0.146, 0.071],
        [-0.051, 0.055, 0.143, 0.072],
        [-0.035, 0.051, 0.133, 0.074],
        [-0.024, 0.047, 0.097, 0.043],
        [-0.003, 0.043, 0.077, 0.023],
        [0.016, 0.044, 0.064, 0.01],
        [0.025, 0.035, 0.047, 0],
      ]);
      oval(ocean, 0, -0.012, -0.031, 0.047, 0.043, 0.036);
      for (const d of [-1, 1]) {
        line(
          ice,
          0.007,
          [d * 0.048, -0.024, 0.012],
          [d * 0.054, -0.046, 0.055],
          [d * 0.052, -0.047, 0.114]
        );
        line(flame, 0.004, [d * 0.047, 0.004, -0.026], [d * 0.051, -0.036, 0.009]);
      }
      for (let j = 0; j < 4; j++) {
        const y = 0.003 - j * 0.01,
          z = 0.083 + j * 0.017;
        line(ice, 0.003, [-0.026, y, z], [0, y + 0.007, z + 0.009], [0.026, y, z + 0.008]);
      }
    });
    leg.sole = sneaker.children[0];
    build(outfit(ankle, true), (cut, oval, line, band) => {
      cut(night, [
        [-0.092, 0, 0, 0.06],
        [-0.091, 0.06, 0.16, 0.06],
        [-0.07, 0.062, 0.16, 0.06],
      ]);
      cut(ice, [
        [-0.071, 0.059, 0.16, 0.06],
        [-0.034, 0.063, 0.152, 0.06],
        [-0.018, 0.059, 0.14, 0.06],
        [0.016, 0.055, 0.078, 0.007],
        [0.073, 0.059, 0.071, 0.018],
        [0.122, 0.064, 0.074, 0.036],
        [0.137, 0.052, 0.06, 0.038],
      ]);
      band(ink, 0.108, 0.033, 0.066, 0.078, 0.032);
      for (let i = 0; i < 3; i++) {
        const y = i * 0.042 - 0.008;
        band(stripe, y, 0.012, 0.067, 0.087, 0.026);
        oval(night, s * 0.065, y, 0.027, 0.009, 0.012, 0.027);
      }
      oval(teal, s * 0.056, 0.013, -0.003, 0.011, 0.021, 0.021);
      // Cambered ski and binding. Sections along Z are defined by the tip profile below.
      const ski = group(ankle);
      winter.push(ski);
      ski.rotation.x = Math.PI / 2;
      build(ski, (cut, oval, line) => {
        const path = [
          [-0.82, 0.027, 0.054],
          [-0.8, 0.056, 0.076],
          [-0.755, 0.058, 0.111],
          [-0.68, 0.056, 0.12],
          [-0.41, 0.048, 0.118],
          [0, 0.041, 0.116],
          [0.42, 0.048, 0.118],
          [0.71, 0.058, 0.12],
          [0.82, 0.064, 0.113],
          [0.89, 0.067, 0.083],
          [0.95, 0.059, 0.036],
          [0.977, 0.03, 0.019],
          [0.98, 0, 0.014],
        ];
        for (const [c, h, r] of [
          [ink, 0.004, 0.009],
          [stripe, -0.004, 0.009],
          [ice, -0.012, 0.004],
        ]) {
          cut(
            c,
            path.map(([z, w, a]) => [z, w, r, a + h])
          );
        }
        for (const z of [-0.096, 0.206]) oval(graphite, 0, z, 0.084, 0.055, 0.05, 0.03);
        for (const z of [-0.62, 0.51, 0.58]) oval(stripe, 0, z, 0.097, 0.044, 0.019, 0.009);
      });
      leg.board = ski.children[0];
    });
    const upper = group(torso, s * 0.191, 0.422),
      fore = group(upper, 0, -0.312),
      hand = group(fore, 0, -0.256),
      pole = outfit(hand, true);
    arms.push({ s, upper, fore, hand, pole });
    build(upper, (cut, oval, line, band) => {
      oval(teal, 0, -0.011, 0, 0.075, 0.067, 0.077);
      cut(teal, [
        [-0.182, 0.059, 0.061],
        [-0.122, 0.067, 0.068],
        [-0.063, 0.074, 0.076],
        [-0.024, 0.076, 0.079],
        [0.012, 0.069, 0.068],
      ]);
      band(ice, -0.148, 0.012, 0.066, 0.066);
      band(ocean, -0.172, 0.023, 0.061, 0.064);
      cut(ink, [
        [-0.329, 0.041, 0.042],
        [-0.279, 0.045, 0.046],
        [-0.229, 0.054, 0.058],
        [-0.15, 0.057, 0.057],
      ]);
      cut(
        ocean,
        [
          [-0.312, 0.046, 0.046],
          [-0.24, 0.056, 0.057],
          [-0.174, 0.059, 0.06],
        ],
        outer - 0.46,
        0.92,
        7
      );
      line(mint, 0.003, [s * 0.076, -0.025, 0.008], [s * 0.07, -0.087, 0.012], [s * 0.066, -0.136, 0.012]);
    });
    build(fore, (cut, oval, line, band) => {
      oval(ink, 0, 0, 0, 0.045, 0.047, 0.046);
      cut(graphite, [
        [-0.266, 0.03, 0.033],
        [-0.23, 0.03, 0.034],
        [-0.149, 0.036, 0.04],
        [-0.084, 0.046, 0.049],
        [-0.049, 0.048, 0.05],
        [-0.021, 0.045, 0.044],
        [0, 0.043, 0.044],
      ]);
      line(sea, 0.003, [s * 0.034, -0.183, 0], [s * 0.048, -0.085, 0], [s * 0.047, -0.045, 0]);
      band(night, -0.222, 0.031, 0.036, 0.038);
      if (s === 1) {
        oval(ink, 0.036, -0.222, 0, 0.011, 0.023, 0.021);
        oval(mint, 0.044, -0.222, 0, 0.005, 0.015, 0.014);
      }
    });
    for (const ski of [true, false])
      build(outfit(hand, ski), (cut, oval, line, band) => {
        const c = ski ? night : warm;
        const r = ski ? 1.18 : 1;
        oval(c, 0, -0.042, 0, 0.028 * r, 0.063 * r, 0.04 * r);
        for (let k = 0; k < 4; k++) {
          oval(
            c,
            -s * 0.005,
            -0.091 + Math.abs(1 - k) * 0.004,
            0.028 - 0.019 * k,
            0.024 * r,
            0.024 * r,
            0.013 * r
          );
        }
        oval(ski ? graphite : skin, -s * 0.021, -0.051, 0.028, 0.016, 0.036, 0.019, -0.39);
        if (ski) band(ink, 0, 0.052, 0.042, 0.048);
      });
    build(pole, (cut, oval, line, band) => {
      band(silver, -0.48, 0.97, 0.006, 0.006);
      band(night, -0.047, 0.183, 0.018, 0.018);
      band(gold, -0.123, 0.018, 0.019, 0.019);
      band(ink, -0.837, 0.143, 0.007, 0.007);
      oval(ice, 0, -0.899, 0, 0.052, 0.006, 0.052);
      oval(flame, 0, -0.897, 0, 0.022, 0.01, 0.022);
      oval(ink, 0, 0.042, 0, 0.017, 0.017, 0.017);
    });
  }

  function light(c, p, x, y, z) {
    const l = new T.DirectionalLight(c, p);
    l.position.set(x, y, z);
    scene.add(l);
  }
  scene.add(new T.HemisphereLight(0xd7efff, 0x6988a1, 1.34));
  light(0xfff3dc, 2.45, 3, 5, 4);
  light(0x69ecff, 3.8, -2, 2, -4);
  light(0xb6d7ff, 1.0, -4, 1, 2);
  const pointer = new T.Vector3(),
    inverse = new T.Quaternion(),
    down = new T.Vector3(0, -1, 0);
  function texture(paint) {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 256;
    const c = sheet.getContext('2d');
    c.translate(128, 128);
    paint(c);
    const map = new T.CanvasTexture(sheet);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  const soft = texture((c) => {
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 127);
    grad.addColorStop(0, '#020913');
    grad.addColorStop(0.52, 'rgba(1,8,15,.55)');
    grad.addColorStop(1, 'rgba(1,8,15,0)');
    c.fillStyle = grad;
    c.fillRect(-128, -128, 256, 256);
  });
  function shadow(w, d) {
    const mat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: soft });
    const o = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
    o.rotation.x = -Math.PI / 2;
    o.scale.set(w, d, 1);
    scene.add(o);
    return o;
  }
  const floor = texture((c) => {
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 124);
    grad.addColorStop(0, 'rgba(70,175,186,.25)');
    grad.addColorStop(1, 'rgba(70,154,178,0)');
    c.fillStyle = grad;
    c.fillRect(-128, -128, 256, 256);
    for (const r of [82, 114]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.lineWidth = r === 82 ? 1.25 : 0.85;
      c.strokeStyle = 'rgba(131,208,216,.34)';
      c.stroke();
    }
    for (let j = 0; j < 60; j++) {
      c.beginPath();
      const u = (j / 60) * TAU,
        a = j % 5 ? 111 : 106;
      c.moveTo(a * cos(u), a * sin(u));
      c.lineTo(116 * cos(u), 116 * sin(u));
      c.lineWidth = j % 5 ? 0.9 : 1.6;
      c.strokeStyle = 'rgba(124,206,223,.48)';
      c.stroke();
    }
  });
  const stage = shadow(1.45, 1.45);
  stage.material.map = floor;
  stage.position.y = -0.005;
  stage.renderOrder = -1;
  const base = shadow(0.8, 1.6);
  base.material.opacity = 0.72;
  for (const leg of legs) leg.shadow = shadow(0.28, 0.55);
  const marker = texture((c) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 126);
    g.addColorStop(0, 'rgba(255,135,35,.64)');
    g.addColorStop(0.55, 'rgba(255,119,26,.33)');
    g.addColorStop(1, 'rgba(255,104,20,0)');
    c.fillStyle = g;
    c.fillRect(-128, -128, 256, 256);
    for (const [r, w, color] of [
      [77, 23, '#fa7820'],
      [77, 10, '#ffe091'],
      [28, 18, '#ff8b21'],
      [20, 20, '#fff3ce'],
    ]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke();
    }
  });
  const pin = new T.Sprite(
    new T.SpriteMaterial({ map: marker, transparent: true, depthWrite: false, depthTest: false })
  );
  pin.renderOrder = 4;
  pin.scale.setScalar(0.245);
  scene.add(pin);

  // Find the lowest rendered point on each pitched outsole or edged ski. The
  // implied pelvis height preserves the input joint angles without foot sliding vertically.
  function supportedHeight(mesh) {
    mesh.updateWorldMatrix(true, false);
    const m = mesh.matrixWorld.elements,
      points = mesh.geometry.attributes.position.array;
    let lowest = Infinity;
    for (let i = 0; i < points.length; i += 3) {
      lowest = min(lowest, m[1] * points[i] + m[5] * points[i + 1] + m[9] * points[i + 2]);
    }
    return body.position.y - m[13] - lowest;
  }

  const runPitch = [
    [0, -7],
    [0.095, 0],
    [0.19, 0],
    [0.285, 29],
    [0.43, 58],
    [0.55, 65],
    [0.72, 37],
    [0.88, 4],
    [1, -7],
  ];
  const walkPitch = [
    [0, -14],
    [0.115, 0],
    [0.49, 0],
    [0.535, 5],
    [0.6, 32],
    [0.68, 37],
    [0.75, 24],
    [0.87, 0],
    [0.97, -14],
    [1, -14],
  ];
  function shoePitch(t, run) {
    const keys = run ? runPitch : walkPitch;
    for (let j = 1; j < keys.length; j++)
      if (t <= keys[j][0]) {
        const [a, u] = keys[j - 1],
          [b, v] = keys[j];
        const q = (t - a) / (b - a);
        return (u + (v - u) * q * q * (3 - 2 * q)) * DEG;
      }
    return 0;
  }
  function pose(kind, phase, flex, thigh, opFlex, opThigh) {
    const ski = kind === 'ski',
      squat = kind === 'squat',
      run = kind === 'run',
      moving = !ski && !squat;
    for (const item of winter) item.visible = ski;
    for (const item of track) item.visible = !ski;
    stage.visible = !ski;
    const turn = ski ? sin(phase * TAU) : 0,
      wave = cos(TAU * (phase - 0.008)),
      bend = (flex + opFlex) / 200;
    const wide = squat ? 0.112 : ski ? 0.119 : 0.091;
    let height = 0,
      forward = 0;
    for (const leg of legs) {
      const { s, hip, thigh: upper, knee, ankle } = leg;
      const t = (phase + (s < 0 ? 0.5 : 0)) % 1;
      const a = (s > 0 ? thigh : opThigh) * DEG,
        b = (s > 0 ? flex : opFlex) * DEG;
      const pitch = moving ? shoePitch(t, run) : 0;
      const tilt = ski ? s * 0.105 - 0.22 * turn : squat ? s * 0.09 : -s * 0.04;
      const dz = hipToKnee * sin(a) + kneeToAnkle * sin(a - b);
      hip.rotation.z = tilt;
      const roll = moving && !run ? -0.014 * s * wave : 0;
      hip.position.set(s * wide, roll, moving ? 0.015 * s * wave : 0);
      upper.rotation.x = -a;
      knee.rotation.x = b;
      ankle.rotation.x = pitch + a - b;
      ankle.rotation.z = -tilt * (ski ? 0.48 : 1);
      ankle.rotation.y = (squat ? 0.16 : moving ? 0.06 : 0) * s;
      leg.drop = supportedHeight(ski ? leg.board : leg.sole);
      height = max(height, leg.drop);
      forward += dz / 2;
    }
    if (ski) {
      height = (legs[0].drop + legs[1].drop) / 2;
      for (const l of legs) l.hip.position.y = l.drop - height;
      pelvis.rotation.z = Math.atan2(legs[0].drop - legs[1].drop, wide * 2);
    } else pelvis.rotation.z = legs[0].hip.position.y / wide;
    if (run) {
      // The swing foot no longer constrains pelvis height during the flight interval.
      const step = phase % 0.5,
        p = clamp((step - 0.3) / 0.2, 0, 1);
      const ballistic = step > 0.3 ? 0.944 - 0.036 * p + 0.205 * p * (1 - p) : 0.908 - step * 0.65;
      height = max(height, ballistic);
    }
    const sway = ski ? 0.16 * turn : moving ? 0.019 * sin(TAU * phase) : 0;
    body.position.set(sway, height, squat ? -forward : ski ? -forward * 0.65 : 0);
    const lean = ski ? 26 + 22 * bend : squat ? 3 + 33 * bend : run ? 12 + 1.4 * sin(phase * TAU * 2) : 5;
    torso.rotation.set(
      lean * DEG,
      moving ? wave * (run ? 0.17 : 0.11) : ski ? -0.16 * turn : 0,
      -turn * 0.11,
      'ZXY'
    );
    head.rotation.set(-lean * DEG * 0.78, moving ? -torso.rotation.y * 0.64 : turn * 0.25, turn * 0.08);
    for (const { s, upper, fore, hand, pole } of arms) {
      const swing = s * cos(TAU * (phase + (run ? 0.067 : 0.048)));
      const angle = ski
        ? 33 + 6 * s * turn
        : squat
          ? 5 + 69 * bend
          : run
            ? -17 - 42 * swing
            : -6 - 23 * swing;
      const elbow = ski ? 62 - 7 * s * turn : squat ? 12 + 6 * bend : run ? 79 - 9 * swing : 24 - 6 * swing;
      upper.rotation.set(-(angle + lean) * DEG, 0, s * (ski ? 0.39 : squat ? 0.11 : 0.12), 'ZXY');
      fore.rotation.set(-elbow * DEG, 0, -s * (run ? 0.19 : ski ? 0.18 : 0.11), 'ZXY');
      hand.rotation.x = ski ? 0.03 : 0.095;
      if (ski) {
        hand.getWorldPosition(pointer);
        const y = clamp((pointer.y - 0.035) / 0.965, 0.3, 0.992);
        const reach = Math.sqrt(1 - y * y);
        hand.getWorldQuaternion(inverse).invert();
        pole.quaternion
          .setFromUnitVectors(down, pointer.set(s * 0.45 * reach, -y, -0.893 * reach).normalize())
          .premultiply(inverse);
      }
    }
    legs[0].knee.getWorldPosition(pin.position);
    for (const leg of legs) {
      leg.ankle.getWorldPosition(pointer);
      const sh = leg.shadow;
      sh.position.set(pointer.x, 0.002, pointer.z + 0.048);
      sh.scale.set(ski ? 0.23 : 0.27, ski ? 1.94 : 0.54, 1);
      sh.material.opacity = ski ? 0.8 : 0.88 * clamp(1 - (height - leg.drop) * 3, 0.08, 1);
    }
  }
  let yaw = 0,
    elevation = 0,
    drag = null,
    previous = null,
    dead = false,
    oldW = 0,
    oldH = 0;
  function draw(kind, phase, flex, thigh, opFlex, opThigh) {
    if (dead) return;
    previous = [kind, phase, flex, thigh, opFlex, opThigh];
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (oldW !== w || oldH !== h) {
      oldW = w;
      oldH = h;
      renderer.setPixelRatio(min(2.5, max(1.5, window.devicePixelRatio || 1)));
      renderer.setSize(w, h, false);
    }
    pose(...previous);
    const ski = kind === 'ski',
      squat = kind === 'squat',
      run = kind === 'run';
    const angle = yaw + (ski ? 25 + 16 * cos(TAU * phase) : 23) * DEG;
    const el = clamp(elevation + (ski ? 12 : 8) * DEG, -0.12, 1.05);
    const sideOn = Math.abs(cos(angle));
    const frontOn = Math.abs(sin(angle));
    const vertical = ski ? max(1.91, 1.57 * cos(el) + 2.1 * sin(el) * frontOn + 0.22) : run ? 2.04 : 1.99;
    const width = ski ? 2.16 : run ? 1.97 : squat ? 1.77 : 1.37;
    const span = max(vertical, ((sideOn * width + frontOn * (ski ? 0.89 : 0.99)) * h) / w);
    const cy = ski ? 0.735 : squat ? 0.86 - 0.00165 * flex : 0.868;
    const cz = squat ? 0.095 : ski ? 0.065 : run ? 0.062 : 0.027;
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * w) / h / 2;
    camera.left = -camera.right;
    camera.position.set(5 * cos(angle) * cos(el), cy + 5 * sin(el), cz + 5 * sin(angle) * cos(el));
    camera.lookAt(0, cy, cz);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function refresh() {
    if (previous) draw(...previous);
  }
  function start(e) {
    if (drag || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, elevation };
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    yaw = drag.yaw + ((e.clientX - drag.x) * TAU) / max(230, canvas.clientWidth);
    elevation = clamp(drag.elevation + (e.clientY - drag.y) * 0.008, -0.24, 0.83);
    refresh();
  }
  function stop(e) {
    if (drag && drag.id === e.pointerId) drag = null;
  }
  function reset() {
    yaw = elevation = 0;
    refresh();
  }
  function key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case 'ArrowLeft':
        yaw -= 12 * DEG;
        break;
      case 'ArrowRight':
        yaw += 12 * DEG;
        break;
      case 'ArrowUp':
        elevation = min(0.83, elevation + 0.1);
        break;
      case 'ArrowDown':
        elevation = max(-0.24, elevation - 0.1);
        break;
      case 'Home':
        yaw = elevation = 0;
        break;
      default:
        return;
    }
    e.preventDefault();
    refresh();
  }
  const handlers = {
    pointerdown: start,
    pointermove: move,
    pointerup: stop,
    pointercancel: stop,
    lostpointercapture: stop,
    dblclick: reset,
    keydown: key,
  };
  const addFocus = !canvas.hasAttribute('tabindex');
  if (addFocus) canvas.tabIndex = 0;
  const touch = canvas.style.touchAction;
  canvas.style.touchAction = 'none';
  for (const [name, fn] of Object.entries(handlers)) canvas.addEventListener(name, fn);
  const ro = new ResizeObserver(refresh);
  ro.observe(canvas);
  function dispose() {
    if (dead) return;
    dead = true;
    ro.disconnect();
    for (const [name, fn] of Object.entries(handlers)) canvas.removeEventListener(name, fn);
    canvas.style.touchAction = touch;
    if (addFocus) canvas.removeAttribute('tabindex');
    const resources = new Set([cloth, soft, marker, floor]);
    scene.traverse((obj) => {
      if (obj.isMesh) resources.add(obj.geometry);
      if (obj.material) resources.add(obj.material);
    });
    for (const item of resources) item.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { draw, dispose };
}
