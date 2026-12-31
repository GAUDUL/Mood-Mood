"""모델 연결 지점. recommend()의 반환 형식만 유지하면 내부를 교체할 수 있습니다."""
COLORS = {"ash_beige": ("beige", "cool"), "beige": ("beige", "warm"), "ash_brown": ("brown", "cool"),
          "choco": ("brown", "warm"), "ash_gray": ("gray", "cool"), "red": ("red", "warm")}
# 임시 가중치: 미용사 검토 필요
WEIGHTS = {"color": .4, "level": .3, "history": .2, "care": .1}


def near(x, y, span):
    return 0 if x is None or y is None else max(0, 1 - abs(x - y) / span)


def color_sim(target, result):
    if target == result:
        return 1
    if result not in COLORS:
        return 0
    a, b = COLORS[target], COLORS[result]
    return .8 if a[0] == b[0] else .4 if a[1] == b[1] else .1


def recommend(q: dict, cases: list[dict]) -> dict:
    ok, unknown, blocked = [], [], {"bleach": 0, "visit": 0, "black": 0}
    for c in cases:
        over = {
            "bleach": c["bleach_count"] is not None and c["bleach_count"] > q["max_bleach"],
            "visit": c["visit_count"] is not None and c["visit_count"] > q["max_visits"],
            "black": bool(q["black_dye_history"] and c["black_dye_history"]
                          and q["black_dye_history"] != c["black_dye_history"]),
        }
        if any(over.values()):
            for k, v in over.items():
                blocked[k] += v
            continue
        hist = (near(q["past_bleach_count"], c["past_bleach_count"], 3)
                + near(q["months_since_last"], c["months_since_last"], 12)) / 2
        parts = {"color": color_sim(q["target_color"], c["result_color"]),
                 "level": near(q["current_level"], c["start_level"], 6), "history": hist,
                 "care": int(not q["maintenance"] or q["maintenance"] == c["maintenance_level"])}
        score = round(100 * sum(WEIGHTS[k] * parts[k] for k in WEIGHTS))
        missing = [label for label, key in [("탈색 횟수", "bleach_count"), ("방문 횟수", "visit_count")]
                   if c[key] is None]
        if q["black_dye_history"] and not c["black_dye_history"]:
            missing.append("흑색 염색 이력")
        (unknown if missing else ok).append({**c, "score": score, "missing": missing})

    def top(rows):
        return sorted(rows, key=lambda r: -r["score"])[:5]

    return {"ok": top(ok), "unknown": top(unknown), "blocked": blocked}
