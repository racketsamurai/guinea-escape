// 명예의 전당 Supabase 연결(app/hall-store.js).
// url = Supabase 프로젝트 주소(https://xxxx.supabase.co), key = 공개 키(Project Settings → API의 anon / publishable 키).
// 공개 키는 화면 코드에 들어가도 되는 키예요(권한은 docs/명예의전당_supabase.sql의 규칙으로 막음). service_role·secret 키는 절대 넣지 마세요.
// 둘 중 하나라도 비어 있으면 이 브라우저(localStorage)에만 저장합니다.
export const HALL_DB = {
  url: '',
  key: '',
};
