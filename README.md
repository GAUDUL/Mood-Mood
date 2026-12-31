# moodmood
시술 이력과 조건에 맞는 염색 사례를 찾는 웹앱

## 실행 (Python 3.10 이상)
    pip install -r requirements.txt
    uvicorn app.main:app --reload
http://localhost:8000 접속, API 문서는 /docs

## 구조
- app/main.py: API와 SQLite
- app/model.py: 검색 로직 (모델 연결 지점)
- static/: 화면
- sample_cases.json: 가상 예시 (실사용 전 [] 로 비우기)

## 배포 전 필수
사례 조회·등록 API에 인증이 없습니다. 미용사 로그인을 추가해야 합니다.
