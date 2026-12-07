// 불러온 그림(p5 이미지)을 게임들이 함께 씁니다. main.js가 시작할 때 채웁니다.
// 비어 있으면(그림 없음·테스트) 각 게임은 코드로 그린 임시 그림을 씁니다.
export const art = { food: {}, maze: {}, press: {}, hall: {}, office: {}, guinea: {} };

// 경로 목록 → p5 이미지. required면 하나라도 실패할 때 오류 화면을 띄우고,
// 아니면 실패한 그림만 빼고(임시 그림 사용) 나머지를 씁니다.
export async function loadArt(p, paths, { required = false } = {}) {
  const entries = await Promise.all(Object.entries(paths).map(async ([id, path]) => {
    try { return [id, await p.loadImage(path)]; }
    catch (error) {
      if (required) throw error;
      console.warn(`그림을 못 불러왔어요(임시 그림 사용): ${path}`); return [id, null];
    }
  }));
  return Object.fromEntries(entries.filter(([, image]) => image));
}
