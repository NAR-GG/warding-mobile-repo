/** 백오피스에서 등록한 광고 한 건. `placement` = home | match_list | match_detail | popup | splash. */
export type Ad = {
  placement: string;
  imageUrl: string;
  /** 이동 주소. 없으면 눌러도 아무 일도 없다. */
  linkUrl: string | null;
};
