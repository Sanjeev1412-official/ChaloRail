from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import sys

from curl_cffi import requests
from curl_cffi.const import CurlOpt

IPV4_CURL_OPTS = {CurlOpt.IPRESOLVE: 1}


def post_chart(session, url: str, json_payload: dict, headers: dict, timeout=(3, 6), attempts=2):
    last_exc = None
    resp = None
    for _ in range(attempts):
        try:
            resp = session.post(
                url,
                json=json_payload,
                headers=headers,
                timeout=timeout,
            )
            if resp.status_code < 500:
                return resp
        except Exception as exc:
            last_exc = exc
    if last_exc:
        raise last_exc
    return resp


def _parse_json_or_text(resp):
    try:
        return resp.json()
    except ValueError:
        return {"_response_text": resp.text[:2000]}


def _fetch_single_vacant(cls: str, base: dict, headers: dict):
    req_payload = {**base, "cls": cls}
    try:
        with requests.Session(impersonate="chrome", curl_options=IPV4_CURL_OPTS) as session:
            resp = post_chart(
                session,
                "https://www.irctc.co.in/online-charts/api/vacantBerth",
                req_payload,
                headers,
            )
            return cls, {"status": resp.status_code, "payload": _parse_json_or_text(resp)}
    except Exception as exc:
        return cls, {"status": 502, "payload": {"error": str(exc)}}


def main() -> int:
    endpoint = sys.argv[1] if len(sys.argv) > 1 else ""
    if endpoint not in {"trainComposition", "vacantBerth", "vacantBerthBatch", "trainCompositionAndVacant"}:
        print("Unsupported IRCTC chart endpoint", file=sys.stderr)
        return 2

    headers = {
        "Origin": "https://railchart.in",
        "Referer": "https://railchart.in/",
    }
    payload = json.load(sys.stdin)

    if endpoint == "vacantBerthBatch":
        classes = payload.get("classes") or []
        base = payload.get("base") or {}
        results = {}
        if classes:
            workers = min(4, len(classes))
            with ThreadPoolExecutor(max_workers=workers) as pool:
                futures = [pool.submit(_fetch_single_vacant, cls, base, headers) for cls in classes]
                for fut in as_completed(futures):
                    cls, res_obj = fut.result()
                    results[cls] = res_obj
        print(json.dumps({"status": 200, "payload": {"results": results}}, ensure_ascii=False))
        return 0

    if endpoint == "trainCompositionAndVacant":
        cls = payload.get("cls")
        comp_req = {
            "trainNo": payload.get("trainNo"),
            "jDate": payload.get("jDate"),
            "boardingStation": payload.get("boardingStation"),
        }
        with requests.Session(impersonate="chrome", curl_options=IPV4_CURL_OPTS) as session:
            comp_resp = post_chart(
                session,
                "https://www.irctc.co.in/online-charts/api/trainComposition",
                comp_req,
                headers,
                timeout=(2.2, 3.2),
                attempts=1,
            )
            comp_body = _parse_json_or_text(comp_resp)
            vacant_result = None
            if comp_resp.status_code == 200 and isinstance(comp_body, dict) and cls:
                chart_dto = comp_body.get("chartStatusResponseDto") or {}
                c1 = chart_dto.get("chartOneFlag") or 0
                c2 = chart_dto.get("chartTwoFlag") or 0
                chart_type = 2 if c2 > 0 else (1 if c1 > 0 else None)
                if chart_type is not None:
                    v_req = {
                        "trainNo": comp_req["trainNo"],
                        "boardingStation": comp_req["boardingStation"],
                        "remoteStation": comp_body.get("remote") or chart_dto.get("remoteStationCode") or comp_body.get("from") or comp_req["boardingStation"],
                        "trainSourceStation": comp_body.get("from") or comp_body.get("trainSourceStation") or comp_req["boardingStation"],
                        "jDate": comp_body.get("trainStartDate") or comp_req["jDate"],
                        "cls": cls,
                        "chartType": chart_type,
                    }
                    try:
                        v_resp = post_chart(
                            session,
                            "https://www.irctc.co.in/online-charts/api/vacantBerth",
                            v_req,
                            headers,
                        )
                        v_body = _parse_json_or_text(v_resp)
                        if (
                            chart_type == 2
                            and c1 > 0
                            and isinstance(v_body, dict)
                            and not v_body.get("vbd")
                        ):
                            v_req_fallback = {**v_req, "chartType": 1}
                            v_resp_fallback = post_chart(
                                session,
                                "https://www.irctc.co.in/online-charts/api/vacantBerth",
                                v_req_fallback,
                                headers,
                            )
                            v_body_fallback = _parse_json_or_text(v_resp_fallback)
                            if isinstance(v_body_fallback, dict) and v_body_fallback.get("vbd"):
                                v_resp = v_resp_fallback
                                v_body = v_body_fallback
                        vacant_result = {"status": v_resp.status_code, "payload": v_body}
                    except Exception as exc:
                        vacant_result = {"status": 502, "payload": {"error": str(exc)}}
        print(
            json.dumps(
                {
                    "status": comp_resp.status_code,
                    "payload": {
                        "composition": comp_body,
                        "vacant": vacant_result,
                    },
                },
                ensure_ascii=False,
            )
        )
        return 0

    with requests.Session(impersonate="chrome", curl_options=IPV4_CURL_OPTS) as session:
        response = post_chart(
            session,
            f"https://www.irctc.co.in/online-charts/api/{endpoint}",
            payload,
            headers,
        )

    body = _parse_json_or_text(response)
    print(json.dumps({"status": response.status_code, "payload": body}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(1)
