"""Read-only source audit. Run from the repository root with Python and Pillow installed."""
import csv
import json
from html import escape
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path("backend/.local/phase14")
OUT = ROOT / "comparisons"
PAIRS = {
    "F001": "759:26241",
    "F002": "759:26158",
    "F003": "759:25665",
    "F004": "759:25698",
    "F005": "759:25765",
    "F005-default": "759:25726",
    "F005-lecturer": "759:25746",
    "F006": "759:25806",
    "F006-confirm": "759:25899",
    "F006-empty": "759:25853",
    "F006-error": "759:25784",
    "F006-lecturer": "759:26360",
    "F006-loading": "759:25877",
    "F006-manual": "759:25832",
    "F007": "759:25918",
    "F007-lecturer": "759:26386",
    "F007-prompt": "759:25939",
    "F008": "759:25558",
    "F008-camera": "759:25959",
    "F008-lecturer": "759:26407",
    "F008-library": "759:25979",
    "F009-1": "759:26051",
    "F009-2": "759:25999",
    "F009-3": "759:26023",
    "F010-1": "759:26120",
    "F010-2": "759:26080",
    "F010-3": "759:26100",
    "F011": "759:26216",
    "F011-avatar": "759:26146",
    "F011-denied": "759:26257",
    "F011-error": "759:26191",
    "F012": "759:26296",
    "F012-error": "759:26268",
    "F013": "759:18382",
    "F013-loading": "759:18440",
    "F013-empty": "759:18471",
    "F014-left": "759:19388",
    "F015-invalid": "759:18625",
    "F015-joined": "759:18678",
    "F015-rejected": "759:19338",
    "F015-qr": "759:19430",
    "F016-loading": "759:18770",
    "F014": "759:18501",
    "F014-archived": "759:18564",
    "F014-empty": "759:18543",
    "F015": "759:18594",
    "F015-pending": "759:18645",
    "F016": "759:18709",
    "F016-empty": "759:18809",
    "F017": "759:18836",
    "F018": "759:18901",
    "F020": "759:18992",
    "F020-live": "759:19057",
    "F020-ended": "759:19123",
    "F021": "759:19190",
    "F021-empty": "759:19265",
    "F022": "759:19291",
    "F023": "759:17523",
    "F023-locked": "759:17567",
    "F024": "759:17611",
    "F024-loading": "759:17678",
    "F024-paused": "759:17737",
    "F024-error": "759:17796",
    "F025": "759:17859",
    "F025-hidden": "759:17885",
    "F026": "759:17889",
    "F026-done": "759:17924",
    "F027": "759:17962",
    "F027-error": "759:18336",
    "F028-empty": "759:18057",
    "F030": "759:18297",
    "F028": "759:18024",
    "F028-edit": "759:18074",
    "F029-empty": "759:18150",
    "F031": "759:23577",
    "F031-empty": "759:23638",
    "F031-submitted-empty": "759:23664",
    "F031-overdue-empty": "759:23690",
    "F032": "759:23716",
    "F032-returned": "759:23782",
    "F032-graded": "759:23821",
    "F039-urgent": "759:24454",
    "F040-blank": "759:24537",
    "F033-uploading": "759:23860",
    "F033-large": "759:23904",
    "F034-preview": "759:23980",
    "F035": "759:24047",
    "F037": "759:24128",
    "F037-upcoming": "759:24159",
    "F038": "759:24221",
    "F038-selected": "759:24268",
    "F038-disconnected": "759:24821",
    "F039-selected": "759:24409",
    "F042": "759:24647",
    "F042-expired": "759:24674",
    "F043-released": "759:24699",
    "F044": "759:24753",
    "F032-sent": "759:23746",
    "F033-draft": "759:24793",
    "F034": "759:23951",
    "F035-late": "759:24070",
    "F036": "759:24093",
    "F037-closed": "759:24190",
    "F038-urgent": "759:24315",
    "F039": "759:24364",
    "F040": "759:24501",
    "F041": "759:24573",
    "F043": "759:24730",
    "F045-empty": "759:24940",
    "F050-new": "759:25446",
    "F045": "759:24898",
    "F046": "759:24959",
    "F047": "759:25024",
    "F048": "759:25091",
    "F049-compose": "759:25233",
    "F049-pending": "759:25261",
    "F049-approved": "759:25301",
    "F049-rejected": "759:25340",
    "F049-cancel": "759:25473",
    "F050": "759:25380",
    "F051": "759:26473",
    "F051-empty": "759:26532",
    "F051-loading": "759:26549",
    "F052": "759:26566",
    "F052-archived": "759:26634",
    "F052-empty": "759:26676",
    "F053": "759:26707",
    "F053-error": "759:26740",
    "F054": "759:26777",
    "F055": "759:26808",
    "F055-settings": "759:27908",
    "F055-archive": "759:27947",
    "F056": "759:26884",
    "F056-pending": "759:26956",
    "F057": "759:27023",
    "F057-error": "759:27075",
    "F058": "759:27141",
    "F059": "759:27172",
    "F059-saved": "759:27333",
    "F059-unsaved": "759:27495",
    "F060": "759:27657",
    "F061": "759:27715",
    "F061-empty": "759:27799",
    "F061-approved": "759:28014",
    "F062": "759:27834",
    "F062-scheduled": "759:27868",
    "F063": "759:21457",
    "F063-empty": "759:21555",
    "F064": "759:21603",
    "F064-saving": "759:21647",
    "F065": "759:21685",
    "F065-error": "759:21722",
    "F065-ready": "759:21759",
    "F066": "759:21797",
    "F066-success": "759:21991",
    "F067": "759:21836",
    "F077": "759:20463",
    "F083": "759:23138",
    "F086": "759:23446",
    "F086-done": "759:23503",
    "F087-student": "759:22181",
    "F094": "759:28099",
    "F101": "759:28272",
    "FA01": "759:25526",
    "FA01b": "759:25579",
    "FA02": "759:25602",
    "FA02b": "759:25624",
    "FA02c": "759:26428",
    "FA02d": "759:26450",
    "FA03": "759:25646",
}
SOURCE = "https://www.figma.com/design/soCqX3gkgZKJEyd53C6yIn/Project-E-Learning?node-id="


def compare(label, source, shot):
    with Image.open(source) as original, Image.open(shot) as actual:
        if original.size != actual.size:
            raise ValueError(f"{label} requires {original.size}, got {actual.size}")
        a, b = original.convert("RGB"), actual.convert("RGB")
    w, h = a.size
    r, g, blue = ImageChops.difference(a, b).split()
    largest = ImageChops.lighter(ImageChops.lighter(r, g), blue)
    difference = round(sum(largest.histogram()[19:]) * 100 / (w * h), 2)
    landscape = w > h
    size = (w + 16, 2 * h + 84) if landscape else (2 * w + 24, h + 46)
    panel = Image.new("RGB", size, "#e2e8f0")
    draw = ImageDraw.Draw(panel)
    draw.text((10, 10), f"Figma {PAIRS[label]} | {label}", fill="#0f172a")
    dx, dy = (8, h + 52) if landscape else (16 + w, 10)
    draw.text((dx, dy), f"API {shot.parent.name} | {difference}% pixels differ above 18/255", fill="#0f172a")
    panel.paste(a, (8, 32))
    panel.paste(b, (dx, dy + 22))
    panel.save(OUT / f"{label}.png")
    return difference


def main():
    frames = json.loads((ROOT / "frames.json").read_text(encoding="utf8"))
    assert len(set(PAIRS.values())) == len(PAIRS)
    labels = {node: key for key, node in PAIRS.items()}
    assert set(labels) <= {frame["id"] for frame in frames}
    OUT.mkdir(exist_ok=True)
    rows, cards = [], []
    total = 0
    renders = 0
    for frame in sorted(frames, key=lambda f: (f["mod"], f["name"])):
        node = frame["id"]
        stem = node.replace(":", "-")
        title = escape(frame["name"])
        source = ROOT / "figma" / f"{stem}.png"
        label = labels.get(node)
        status = "Source render unavailable"
        media = ""
        if source.is_file():
            with Image.open(source) as original:
                if frame["mod"] != 12:
                    assert original.size == (int(frame["width"]), int(frame["height"])), node
                original.verify()
            total += 1
            status = "Source only"
            media = f'<img loading="lazy" alt="Figma {node}" src="../figma/{stem}.png">'
        if label:
            shot = ROOT / "fixture" / f"{label}-current.png"
            if not shot.is_file():
                shot = ROOT / "live" / shot.name
            if shot.is_file():
                with Image.open(shot) as actual:
                    if frame["mod"] != 12:
                        assert actual.size == (int(frame["width"]), int(frame["height"])), label
                    actual.verify()
                renders += 1
                if source.is_file():
                    diff = compare(label, source, shot)
                    rows.append([label, node, shot.parent.name, diff])
                    status = f"{label} · {diff}% different · {shot.parent.name}"
                    media = f'<a href="{label}.png"><img loading="lazy" alt="{label} pair" src="{label}.png"></a>'
                else:
                    status = f"{label} · {shot.parent.name} only · missing Figma render"
                    media = f'<img loading="lazy" alt="{label} app" src="../{shot.parent.name}/{shot.name}">'
        cards.append(f'<details><summary><b>M{frame["mod"]} · {title}</b> <span>{status}</span></summary>'
                     f'<p><a href="{SOURCE}{stem}">Figma {node}</a></p>{media}</details>')
    with (OUT / "metrics.csv").open("w", encoding="utf8", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(["frame", "figma", "browser_run", "percent_changed"])
        writer.writerows(rows)
    heading = f"{len(rows)} comparisons · {renders} app captures · {total} references · {len(frames)} variants"
    intro = """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>Nét Học · Visual audit</title><style>
    body{max-width:1000px;margin:auto;padding:24px;font:16px/1.55 system-ui;color:#0f172a;background:#f8fafc}
    summary{cursor:pointer;padding:12px;border-bottom:1px solid #dbeafe}span{color:#475569;display:block}
    a{color:#1d4ed8}img{max-width:100%;height:auto}details[open]{background:white;padding:12px}
    </style><h1>Nét Học · Visual audit</h1>"""
    explanation = """<p>Expand a frame to inspect it. Comparisons show Figma first and the API build second.
    A pixel counts when any RGB channel differs by more than 18 out of 255.
    Data, clocks, system chrome and video content are included. No visual acceptance threshold is implied.
    Module 12 is the toast section.</p>"""
    (OUT / "index.html").write_text(intro + heading + explanation + "".join(cards), encoding="utf8")
    print(heading)


if __name__ == "__main__":
    main()
