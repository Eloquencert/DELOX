import { animate, createTimeline } from 'animejs';
import { memo, useEffect, useRef } from 'react';

const WIDTH = 640;
const HEIGHT = 520;
const TILE_COUNT = 48;

/** The card that travels across the board, and the line on it. Drawn last, so they stay on top. */
const MOVING_CARD = 46;
const MOVING_LINE = 47;

type Tone = 'solid' | 'soft' | 'accent';

interface Tile {
    x: number;
    y: number;
    width: number;
    height: number;
    tone: Tone;
}

const toneFill: Record<Tone, string> = {
    solid: 'var(--text-primary)',
    soft: 'var(--bg-surface)',
    accent: 'var(--accent-highlight)',
};

function buildTiles(tileAt: (index: number) => Tile): Tile[] {
    return Array.from({ length: TILE_COUNT }, (_, index) => tileAt(index));
}

const gridTiles = buildTiles((index) => {
    const cell = (index * 19) % TILE_COUNT;
    const column = cell % 8;
    const row = Math.floor(cell / 8);
    const diagonal = (column + row * 3) % 7;

    return {
        x: 40 + column * 72,
        y: 52 + row * 72,
        width: 56,
        height: 56,
        tone: diagonal === 0 ? 'accent' : diagonal % 2 === 0 ? 'soft' : 'solid',
    };
});

const BOARD_TOP = 30;
const CARD_STEP = 68;
const cardPosition = (column: number, row: number) => ({
    x: 24 + column * 152,
    y: BOARD_TOP + 44 + row * CARD_STEP,
});

const boardTiles = (() => {
    const boxes: Tile[] = [];
    const lines: Tile[] = [];

    [6, 4, 5, 4].forEach((cards, column) => {
        const { x } = cardPosition(column, 0);
        boxes.push({
            x,
            y: BOARD_TOP,
            width: 136,
            height: 28,
            tone: 'solid',
        });
        lines.push({
            x: x + 114,
            y: BOARD_TOP + 8,
            width: 12,
            height: 12,
            tone: 'accent',
        });

        for (let row = 0; row < cards; row += 1) {
            const card = cardPosition(column, row);
            boxes.push({ ...card, width: 136, height: 56, tone: 'soft' });
            lines.push({
                x: card.x + 14,
                y: card.y + 16,
                width: 48 + ((column * 31 + row * 23) % 52),
                height: 8,
                tone: 'solid',
            });
        }
    });

    const start = cardPosition(1, 4);

    return [
        ...boxes,
        ...lines,
        { ...start, width: 136, height: 56, tone: 'soft' as const },
        {
            x: start.x + 14,
            y: start.y + 16,
            width: 84,
            height: 8,
            tone: 'solid' as const,
        },
    ];
})();

const barTiles = (() => {
    const heights = [2, 3, 4, 5, 6, 8, 9, 11];

    return heights.flatMap((height, column) =>
        Array.from({ length: height }, (_, row): Tile => ({
            x: 40 + column * 72,
            y: 480 - (row + 1) * 40,
            width: 56,
            height: 32,
            tone:
                column === heights.length - 1
                    ? 'accent'
                    : row === height - 1
                      ? 'solid'
                      : 'soft',
        })),
    );
})();

const rings = [
    { count: 10, radius: 84, direction: 1, tone: 'accent' },
    { count: 16, radius: 150, direction: -1, tone: 'solid' },
    { count: 22, radius: 216, direction: 1, tone: 'soft' },
] as const;

const ringTilesAt = (turn: number): Tile[] =>
    rings.flatMap(({ count, radius, direction, tone }) =>
        Array.from({ length: count }, (_, index) => {
            const angle = (index / count + turn * direction) * Math.PI * 2;

            return {
                x: WIDTH / 2 + Math.cos(angle) * radius - 14,
                y: HEIGHT / 2 + Math.sin(angle) * radius - 14,
                width: 28,
                height: 28,
                tone,
            };
        }),
    );

const ringTiles = ringTilesAt(0);

function HeroMotionScene() {
    const sceneRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        const scene = sceneRef.current;

        if (!scene) {
            return;
        }

        const groups = [...scene.querySelectorAll<SVGGElement>('g')];
        const tiles = [...scene.querySelectorAll<SVGRectElement>('rect')];

        const paint = (formation: Tile[]) =>
            tiles.forEach((tile, index) => {
                tile.style.transitionDelay = `${index * 8}ms`;
                tile.style.fill = toneFill[formation[index].tone];
            });

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            boardTiles.forEach(({ x, y, width, height }, index) => {
                Object.entries({ x, y, width, height }).forEach(
                    ([name, value]) =>
                        tiles[index].setAttribute(name, String(value)),
                );
            });
            paint(boardTiles);

            return;
        }

        const morphTo = (formation: Tile[]) => ({
            x: (_: unknown, index = 0) => formation[index].x,
            y: (_: unknown, index = 0) => formation[index].y,
            width: (_: unknown, index = 0) => formation[index].width,
            height: (_: unknown, index = 0) => formation[index].height,
            duration: 850,
            delay: (_: unknown, index = 0) => index * 9,
            ease: 'inOutQuart',
        });

        const distanceFromCenter = (index: number) =>
            Math.hypot(
                gridTiles[index].x + 28 - WIDTH / 2,
                gridTiles[index].y + 28 - HEIGHT / 2,
            );
        const orbit = { turn: 0 };
        const destination = cardPosition(3, 4);

        const timeline = createTimeline({ loop: true })
            .add(
                tiles,
                {
                    scale: [
                        { to: 0.55, duration: 260, ease: 'outQuad' },
                        { to: 1, duration: 520, ease: 'outBack(2.2)' },
                    ],
                    delay: (_: unknown, index = 0) =>
                        distanceFromCenter(index) * 1.6,
                },
                300,
            )
            .call(() => paint(boardTiles), 1900)
            .add(tiles, morphTo(boardTiles), 1900)
            .call(() => {
                tiles[MOVING_CARD].style.transitionDelay = '0ms';
                tiles[MOVING_CARD].style.fill = toneFill.accent;
            }, 3500)
            .add(
                tiles[MOVING_CARD],
                { ...destination, duration: 750, ease: 'inOutCubic' },
                3500,
            )
            .add(
                tiles[MOVING_LINE],
                {
                    x: destination.x + 14,
                    y: destination.y + 16,
                    duration: 750,
                    ease: 'inOutCubic',
                },
                3500,
            )
            .call(() => paint(barTiles), 5200)
            .add(tiles, morphTo(barTiles), 5200)
            .call(() => paint(ringTiles), 7500)
            .add(tiles, morphTo(ringTiles), 7500)
            .add(
                orbit,
                {
                    turn: [0, 1],
                    duration: 3600,
                    ease: 'inOutSine',
                    onUpdate: () =>
                        ringTilesAt(orbit.turn).forEach(({ x, y }, index) => {
                            tiles[index].setAttribute('x', String(x));
                            tiles[index].setAttribute('y', String(y));
                        }),
                },
                8850,
            )
            .call(() => paint(gridTiles), 12500)
            .add(tiles, morphTo(gridTiles), 12500);

        const sendWave = (source: SVGRectElement, reach: number) => {
            const centers = tiles.map((tile) => ({
                x: tile.x.baseVal.value + tile.width.baseVal.value / 2,
                y: tile.y.baseVal.value + tile.height.baseVal.value / 2,
            }));
            const origin = centers[tiles.indexOf(source)];
            const distances = centers.map(({ x, y }) =>
                Math.hypot(x - origin.x, y - origin.y),
            );

            groups.forEach((group, index) => {
                if (distances[index] > reach) {
                    return;
                }

                animate(group, {
                    scale: [
                        { to: 0.72, duration: 140, ease: 'outQuad' },
                        { to: 1, duration: 480, ease: 'outBack(2.5)' },
                    ],
                    delay: distances[index] * 1.2,
                });
            });
        };

        const handlePointerOver = (event: PointerEvent) => {
            if (
                event.pointerType === 'mouse' &&
                event.target instanceof SVGRectElement
            ) {
                sendWave(event.target, 90);
            }
        };
        const handlePointerDown = (event: PointerEvent) => {
            if (event.target instanceof SVGRectElement) {
                sendWave(event.target, Infinity);
            }
        };

        scene.addEventListener('pointerover', handlePointerOver);
        scene.addEventListener('pointerdown', handlePointerDown);

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                timeline.resume();
            } else {
                timeline.pause();
            }
        });
        observer.observe(scene);

        return () => {
            observer.disconnect();
            scene.removeEventListener('pointerover', handlePointerOver);
            scene.removeEventListener('pointerdown', handlePointerDown);
            timeline.revert();
        };
    }, []);

    return (
        <svg
            ref={sceneRef}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="block w-full select-none overflow-visible"
            aria-hidden="true"
        >
            {gridTiles.map(({ x, y, width, height, tone }, index) => (
                <g
                    key={index}
                    className="origin-center [transform-box:fill-box]"
                >
                    <rect
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        rx={2}
                        strokeWidth={1.5}
                        className="origin-center stroke-border transition-[fill] duration-500 [transform-box:fill-box]"
                        style={{ fill: toneFill[tone] }}
                    />
                </g>
            ))}
        </svg>
    );
}

export default memo(HeroMotionScene);
