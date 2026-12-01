(function (global) {
  "use strict";

  const MALLETS = [
    {
      id: 0,
      key: "1",
      label: "GATE I",
      note: "C4",
      freq: 261.63,
      color: "#f5c156",
      x: 340,
      y: 545,
      w: 128,
      h: 44
    },
    {
      id: 1,
      key: "2",
      label: "GATE II",
      note: "E4",
      freq: 329.63,
      color: "#38d9d4",
      x: 536,
      y: 545,
      w: 128,
      h: 44
    },
    {
      id: 2,
      key: "3",
      label: "GATE III",
      note: "G4",
      freq: 392.0,
      color: "#ff8c5a",
      x: 732,
      y: 545,
      w: 128,
      h: 44
    }
  ];

  const LEVELS = [
    {
      number: 1,
      code: "01",
      title: "THE FIRST RHYTHM",
      subtitle: "Introductory Clepsydra — Match both vessels as tides shift.",
      difficulty: "Introductory",
      timeLimit: 75,
      tideInterval: 10.0,
      tideWarningTime: 2.5,
      beatPeriod: 0.8, // 75 BPM
      tolerance: 5.0,
      lockHoldRequired: 0.65,
      inletRate: 0.9,
      outletRate: 0.9,
      inletVessel: 0,
      outletVessel: 1,
      vessels: [
        {
          id: 0,
          name: "ALPHA",
          x: 265,
          y: 165,
          w: 155,
          h: 225,
          startLevel: 75,
          target: 48
        },
        {
          id: 1,
          name: "OMEGA",
          x: 780,
          y: 165,
          w: 155,
          h: 225,
          startLevel: 25,
          target: 50
        }
      ],
      gates: [
        {
          id: 0,
          malletIndex: 0,
          label: "I",
          note: "C4",
          from: 0,
          to: 1,
          x: 600,
          y: 278,
          flowRate: 9.0,
          openDuration: 1.0,
          cooldownDuration: 0.35,
          unlocked: true,
          path: [
            { x: 420, y: 278 },
            { x: 780, y: 278 }
          ]
        },
        {
          id: 1,
          malletIndex: 1,
          label: "II",
          note: "E4",
          from: 0,
          to: 1,
          x: 600,
          y: 350,
          flowRate: 0,
          openDuration: 1.5,
          cooldownDuration: 0.35,
          unlocked: false,
          path: []
        },
        {
          id: 2,
          malletIndex: 2,
          label: "III",
          note: "G4",
          from: 0,
          to: 1,
          x: 600,
          y: 390,
          flowRate: 0,
          openDuration: 1.5,
          cooldownDuration: 0.35,
          unlocked: false,
          path: []
        }
      ],
      dampeners: []
    },
    {
      number: 2,
      code: "02",
      title: "THE HIGH-PRESSURE FINALE",
      subtitle: "Three interconnected vessels, rapid tide reversals, and off-beat dampeners.",
      difficulty: "Hard",
      timeLimit: 90,
      tideInterval: 7.5,
      tideWarningTime: 2.0,
      beatPeriod: 0.72, // ~83.3 BPM
      tolerance: 4.5,
      lockHoldRequired: 0.7,
      inletRate: 1.0,
      outletRate: 1.0,
      inletVessel: 0,
      outletVessel: 2,
      vessels: [
        {
          id: 0,
          name: "SOLIS",
          x: 195,
          y: 168,
          w: 138,
          h: 210,
          startLevel: 82,
          target: 34
        },
        {
          id: 1,
          name: "LYRA",
          x: 531,
          y: 168,
          w: 138,
          h: 210,
          startLevel: 18,
          target: 52
        },
        {
          id: 2,
          name: "NOCTIS",
          x: 867,
          y: 168,
          w: 138,
          h: 210,
          startLevel: 50,
          target: 64
        }
      ],
      gates: [
        {
          id: 0,
          malletIndex: 0,
          label: "I",
          note: "C4",
          from: 0,
          to: 1,
          x: 432,
          y: 252,
          flowRate: 7.5,
          openDuration: 1.0,
          cooldownDuration: 0.35,
          unlocked: true,
          path: [
            { x: 333, y: 252 },
            { x: 531, y: 252 }
          ]
        },
        {
          id: 1,
          malletIndex: 1,
          label: "II",
          note: "E4",
          from: 1,
          to: 2,
          x: 768,
          y: 252,
          flowRate: 7.5,
          openDuration: 1.0,
          cooldownDuration: 0.35,
          unlocked: true,
          path: [
            { x: 669, y: 252 },
            { x: 867, y: 252 }
          ]
        },
        {
          id: 2,
          malletIndex: 2,
          label: "III",
          note: "G4",
          from: 0,
          to: 2,
          x: 600,
          y: 416,
          flowRate: 7.5,
          openDuration: 1.0,
          cooldownDuration: 0.35,
          unlocked: true,
          path: [
            { x: 264, y: 378 },
            { x: 264, y: 416 },
            { x: 936, y: 416 },
            { x: 936, y: 378 }
          ]
        }
      ],
      dampeners: [
        {
          id: 0,
          minX: 405,
          maxX: 795,
          y: 134,
          speed: 0.62,
          phase: 0,
          radius: 56
        },
        {
          id: 1,
          minX: 405,
          maxX: 795,
          y: 134,
          speed: 0.62,
          phase: Math.PI * 0.5,
          radius: 56
        }
      ]
    }
  ];

  global.ClepsydraData = {
    CANVAS_W: 1200,
    CANVAS_H: 680,
    MALLETS,
    LEVELS
  };
})(window);
