export interface LegalSubsection {
  id: string;
  heading: string;
  paragraphs: string[];
}

export interface LegalSection {
  id: string;
  title: string;
  summary: string;
  subsections?: LegalSubsection[];
  bullets?: Array<{ text: string; url?: string }>;
  checklist?: string[];
}

export const LEGAL_DOCUMENT_META = {
  brand: 'solsticeQuiz',
  title: 'Điều khoản sử dụng và chính sách bảo vệ dữ liệu',
  version: 'Phiên bản dự thảo 1.0',
  draftDate: '01/12/2026',
  website: 'https://solsticequiz.vercel.app/',
  operator: '[Tên cá nhân/tổ chức hợp pháp]',
  address: '[Địa chỉ]',
  email: '[Email chính thức]',
  effectiveDate: '[Ngày công bố sau khi hoàn tất rà soát]',
  notice:
    'Tài liệu dự thảo dành cho nền tảng luyện tập, tạo đề từ tài liệu, hỗ trợ AI và các tính năng học tập mở rộng. Các nội dung mô tả tính năng chưa phát hành chỉ áp dụng khi tính năng được triển khai và thông báo phù hợp. Không phải ý kiến pháp lý chính thức; cần đối chiếu cấu hình thực tế và được người có chuyên môn rà soát trước khi công bố.',
};

export const LEGAL_SECTIONS: LegalSection[] = [
  {
    id: 'phan-1',
    title: 'Phần 1. Quy định chung và phạm vi dịch vụ',
    summary: 'Chủ thể vận hành, mục đích nền tảng, giải thích thuật ngữ, độ tuổi và phạm vi lãnh thổ.',
    subsections: [
      {
        id: '1.1',
        heading: '1.1. Chủ thể và phạm vi áp dụng',
        paragraphs: [
          'solsticeQuiz là tên gọi của nền tảng do chủ thể vận hành được xác định ở đầu tài liệu cung cấp. Điều khoản áp dụng đối với khách truy cập, người học, giáo viên, người giám hộ và tổ chức sử dụng dịch vụ. Không mặc nhiên xác lập quan hệ đại diện, hợp tác với trường học hoặc cơ quan nhà nước.',
        ],
      },
      {
        id: '1.2',
        heading: '1.2. Mục đích dịch vụ',
        paragraphs: [
          'Nền tảng hỗ trợ tạo, quản lý, trộn và làm đề luyện tập; phân tích kết quả và hỗ trợ học tập. Dịch vụ không phải cơ sở cấp văn bằng, không thay thế giáo viên, không chứng nhận năng lực chính thức hoặc bảo đảm kết quả kỳ thi.',
        ],
      },
      {
        id: '1.3',
        heading: '1.3. Giải thích thuật ngữ',
        paragraphs: [
          'Tài liệu đầu vào là tệp, văn bản hoặc dữ liệu người dùng cung cấp. Đề thi là tập hợp câu hỏi, đáp án và lời giải. AI là hệ thống tạo hoặc phân tích nội dung tự động. Dữ liệu cá nhân là thông tin thuộc phạm vi bảo vệ theo pháp luật hiện hành. Local-first là ưu tiên xử lý hoặc lưu tại thiết bị khi khả thi, không đồng nghĩa không có truyền dữ liệu qua mạng.',
        ],
      },
      {
        id: '1.4',
        heading: '1.4. Chấp thuận điều khoản',
        paragraphs: [
          'Người dùng được cung cấp điều khoản trước khi chấp thuận. Việc đồng ý điều khoản dịch vụ không tự động thay thế sự đồng ý xử lý dữ liệu cá nhân khi pháp luật yêu cầu. Người dùng có thể từ chối tính năng tùy chọn mà không bị hạn chế các chức năng không phụ thuộc tính năng đó.',
        ],
      },
      {
        id: '1.5',
        heading: '1.5. Điều kiện độ tuổi',
        paragraphs: [
          'Người dùng phải có năng lực giao kết phù hợp. Trường hợp chưa thành niên, việc sử dụng và giao dịch phải tuân theo quy định về đại diện, năng lực hành vi và bảo vệ trẻ em. Khi cần, nền tảng phải có cơ chế xác minh độ tuổi và sự đồng ý hợp lệ của người đại diện; không chỉ dựa vào một ô xác nhận chung.',
        ],
      },
      {
        id: '1.6',
        heading: '1.6. Phạm vi lãnh thổ',
        paragraphs: [
          'Chính sách được xây dựng trước hết theo pháp luật Việt Nam. Nếu cung cấp dịch vụ tại quốc gia khác, các quyền bắt buộc tại quốc gia đó vẫn được bảo lưu; chủ thể vận hành phải đánh giá nghĩa vụ bổ sung trước khi mở rộng.',
        ],
      },
    ],
  },
  {
    id: 'phan-2',
    title: 'Phần 2. Tài khoản, quyền sử dụng và hành vi bị cấm',
    summary: 'Quyền người dùng, sử dụng hợp pháp, liêm chính học thuật và xử lý vi phạm.',
    subsections: [
      {
        id: '2.1',
        heading: '2.1. Tài khoản và xác thực',
        paragraphs: [
          'Nếu có đăng ký tài khoản, người dùng cung cấp thông tin cần thiết, chính xác, bảo vệ thông tin đăng nhập và thông báo khi phát hiện truy cập bất thường. Không chia sẻ mật khẩu, mã xác thực hoặc sử dụng tài khoản người khác trái phép.',
        ],
      },
      {
        id: '2.2',
        heading: '2.2. Quyền của người dùng',
        paragraphs: [
          'Người dùng được truy cập tính năng theo phạm vi được cung cấp, quản lý nội dung của mình, nhận thông tin về hạn chế dịch vụ, gửi phản hồi và thực hiện quyền dữ liệu cá nhân. Các quyền bắt buộc theo pháp luật không bị loại trừ bởi điều khoản này.',
        ],
      },
      {
        id: '2.3',
        heading: '2.3. Sử dụng được phép',
        paragraphs: [
          'Sử dụng dịch vụ cho việc tự học, ôn tập, giảng dạy và các mục đích hợp pháp. Giáo viên hoặc tổ chức chỉ được nhập dữ liệu học sinh khi có thẩm quyền và căn cứ xử lý phù hợp.',
        ],
      },
      {
        id: '2.4',
        heading: '2.4. Hành vi bị nghiêm cấm',
        paragraphs: [
          'Không tải mã độc, tài liệu bị cấm, dữ liệu đánh cắp, nội dung xâm hại trẻ em, quấy rối, lừa đảo, mạo danh hoặc xâm phạm quyền riêng tư. Không khai thác lỗ hổng để truy cập trái phép, vượt giới hạn API, phá hoại, tự động gửi yêu cầu gây quá tải hoặc thu thập dữ liệu người khác trái phép.',
        ],
      },
      {
        id: '2.5',
        heading: '2.5. Liêm chính học thuật',
        paragraphs: [
          'Không sử dụng solsticeQuiz để gian lận trong kỳ thi, phát tán đề mật, làm bài thay người khác hoặc vi phạm quy chế đánh giá. Việc sử dụng AI phải phù hợp quy định của đơn vị giáo dục; người học chịu trách nhiệm về bài nộp của mình.',
        ],
      },
      {
        id: '2.6',
        heading: '2.6. Xử lý vi phạm',
        paragraphs: [
          'Tùy mức độ và căn cứ, solsticeQuiz có thể cảnh báo, giới hạn tính năng, gỡ nội dung hoặc đình chỉ tài khoản nếu có. Trừ trường hợp khẩn cấp hoặc pháp luật không cho phép, người dùng được thông báo lý do và có cơ hội giải trình. Biện pháp phải tương xứng, không làm mất quyền khiếu nại hợp pháp.',
        ],
      },
    ],
  },
  {
    id: 'phan-3',
    title: 'Phần 3. Tài liệu, đề thi và sở hữu trí tuệ',
    summary: 'Quyền sở hữu tài liệu đầu vào, phạm vi xử lý, đầu ra AI và thông báo xâm phạm.',
    subsections: [
      {
        id: '3.1',
        heading: '3.1. Quyền đối với tài liệu đầu vào',
        paragraphs: [
          'Người dùng giữ các quyền hợp pháp mà mình có đối với tài liệu. Việc tải lên không chuyển quyền sở hữu cho solsticeQuiz. Người dùng cần kiểm tra quyền sao chép, chuyển thể và chia sẻ trước khi nhập sách, đề thi, hình ảnh hoặc tài liệu của bên thứ ba; mục đích học tập không mặc nhiên cho phép mọi hình thức sao chép.',
        ],
      },
      {
        id: '3.2',
        heading: '3.2. Phạm vi cho phép xử lý',
        paragraphs: [
          'Người dùng cho phép solsticeQuiz xử lý tài liệu trong phạm vi cần thiết để thực hiện chức năng đã yêu cầu, như trích xuất, phân tích, tạo câu hỏi, lưu và hiển thị. Quyền này không độc quyền, giới hạn theo mục đích và thời gian cần thiết; không mặc nhiên cho phép bán tài liệu, công khai hoặc huấn luyện mô hình.',
        ],
      },
      {
        id: '3.3',
        heading: '3.3. Nội dung do AI tạo',
        paragraphs: [
          'Người dùng có thể sử dụng đầu ra hợp pháp theo phạm vi quyền mà pháp luật và điều khoản nhà cung cấp cho phép. Đầu ra có thể tương tự nội dung của người khác; solsticeQuiz không bảo đảm tính độc quyền hoặc khả năng đăng ký quyền tác giả. Người dùng cần kiểm tra nguồn và quyền trước khi công bố.',
        ],
      },
      {
        id: '3.4',
        heading: '3.4. Ghép và trộn đề',
        paragraphs: [
          'Khi ghép nhiều nguồn, các hạn chế bản quyền của từng nguồn tiếp tục áp dụng. Việc thay đổi thứ tự, chỉnh sửa hoặc trộn câu hỏi không tự động loại bỏ quyền của tác giả ban đầu. Nếu có chức năng ghi nguồn, người dùng nên giữ thông tin xuất xứ.',
        ],
      },
      {
        id: '3.5',
        heading: '3.5. Tài sản của nền tảng',
        paragraphs: [
          'Mã nguồn, giao diện, tên gọi, biểu tượng và nội dung thuộc quyền hợp pháp của chủ thể vận hành hoặc bên cấp phép được bảo vệ theo quy định. Thành phần mã nguồn mở vẫn tuân theo giấy phép tương ứng; điều khoản này không hạn chế quyền mà giấy phép đó trao.',
        ],
      },
      {
        id: '3.6',
        heading: '3.6. Thông báo xâm phạm',
        paragraphs: [
          'Chủ thể quyền có thể gửi thông báo gồm thông tin liên hệ, mô tả tác phẩm, vị trí nội dung bị phản ánh, căn cứ quyền và yêu cầu xử lý. solsticeQuiz xem xét, có thể hạn chế truy cập trong khi xác minh, thông báo bên liên quan khi phù hợp và tiếp nhận phản hồi. Không yêu cầu công khai giấy tờ cá nhân không cần thiết.',
        ],
      },
    ],
  },
  {
    id: 'phan-4',
    title: 'Phần 4. Chính sách sử dụng trí tuệ nhân tạo',
    summary: 'Minh bạch AI, giới hạn quyết định tự động, an toàn dữ liệu đầu vào và phản hồi.',
    subsections: [
      {
        id: '4.1',
        heading: '4.1. Phạm vi AI',
        paragraphs: [
          'Các chức năng AI có thể bao gồm chuyển tài liệu thành đề, tạo câu hỏi, gợi ý lời giải và cá nhân hóa luyện tập. Nếu tích hợp GroqCloud, nội dung cần xử lý có thể được gửi qua máy chủ ứng dụng đến API của nhà cung cấp. Chức năng trộn đề có sẵn tại thiết bị có thể không cần gọi AI nếu được triển khai theo thiết kế local-first.',
        ],
      },
      {
        id: '4.2',
        heading: '4.2. Minh bạch và lựa chọn',
        paragraphs: [
          'Trước khi gửi nội dung tới AI, giao diện cần thông báo mục đích, loại dữ liệu gửi, bên nhận và hạn chế liên quan. Kết quả do AI tạo cần được nhận diện phù hợp. Người dùng có thể không sử dụng AI và dùng chức năng thủ công nếu chức năng đó khả dụng.',
        ],
      },
      {
        id: '4.3',
        heading: '4.3. Sai sót của AI',
        paragraphs: [
          'AI có thể tạo đáp án sai, câu hỏi trùng, công thức lỗi, thông tin thiếu căn cứ hoặc nội dung không phù hợp chương trình. Giáo viên và người học cần kiểm tra trước khi sử dụng, nhất là trước khi dùng đề để đánh giá chính thức.',
        ],
      },
      {
        id: '4.4',
        heading: '4.4. Giới hạn quyết định tự động',
        paragraphs: [
          'Điểm số và đề xuất học tập chỉ mang tính hỗ trợ. Không nên dùng kết quả AI làm căn cứ duy nhất để quyết định tuyển sinh, xếp loại, kỷ luật hoặc các quyết định có ảnh hưởng đáng kể đến học sinh. Người bị ảnh hưởng cần có kênh yêu cầu xem xét bởi con người.',
        ],
      },
      {
        id: '4.5',
        heading: '4.5. An toàn dữ liệu đầu vào',
        paragraphs: [
          'Không gửi mật khẩu, khóa API, hồ sơ sức khỏe, số định danh, thông tin riêng tư của học sinh hoặc tài liệu mật lên AI khi chưa có căn cứ và biện pháp phù hợp. Nền tảng cần giảm thiểu dữ liệu, loại bỏ định danh không cần thiết và kiểm soát nội dung trước khi chuyển tới bên thứ ba.',
        ],
      },
      {
        id: '4.6',
        heading: '4.6. Giới hạn kỹ thuật và phản hồi',
        paragraphs: [
          'Tốc độ, số lượt và khả năng xử lý phụ thuộc hạn mức API, kích thước tài liệu và tình trạng nhà cung cấp. Khi có lỗi, người dùng có thể sửa hoặc báo cáo kết quả. Chủ thể vận hành cần đánh giá phân loại rủi ro AI và thực hiện nghĩa vụ minh bạch, giám sát, báo cáo theo pháp luật áp dụng.',
        ],
      },
    ],
  },
  {
    id: 'phan-5',
    title: 'Phần 5. Quyền riêng tư và bảo vệ dữ liệu cá nhân',
    summary: 'Lưu trữ thiết bị, bên nhận dữ liệu, dữ liệu trẻ em, quyền chủ thể dữ liệu và bảo mật.',
    subsections: [
      {
        id: '5.1',
        heading: '5.1. Vai trò và căn cứ xử lý',
        paragraphs: [
          'Chủ thể vận hành xác định vai trò kiểm soát, xử lý hoặc đồng kiểm soát theo từng luồng dữ liệu thực tế. Việc xử lý phải có mục đích cụ thể, căn cứ hợp pháp và giới hạn cần thiết. Khi dựa trên sự đồng ý, sự đồng ý phải rõ ràng, tự nguyện và có thể chứng minh; im lặng không được coi là đồng ý.',
        ],
      },
      {
        id: '5.2',
        heading: '5.2. Nhóm dữ liệu có thể xử lý',
        paragraphs: [
          'Tùy chức năng: thông tin tài khoản nếu có; tài liệu, câu hỏi, đáp án, tiến độ; dữ liệu thiết bị, IP, thời gian yêu cầu và nhật ký lỗi; thông tin liên hệ khi hỗ trợ. Danh mục này là phạm vi dự kiến, không khẳng định tất cả đang được thu thập. Chủ thể vận hành phải công bố danh mục thực tế trước khi áp dụng.',
        ],
      },
      {
        id: '5.3',
        heading: '5.3. Mục đích xử lý',
        paragraphs: [
          'Cung cấp chức năng người dùng yêu cầu, duy trì phiên sử dụng, bảo mật, phát hiện lạm dụng, hỗ trợ kỹ thuật và thực hiện nghĩa vụ pháp lý. Phân tích hành vi, quảng cáo hoặc huấn luyện AI bằng dữ liệu cá nhân không thuộc mục đích mặc định; nếu triển khai phải có căn cứ và thông báo riêng.',
        ],
      },
      {
        id: '5.4',
        heading: '5.4. Lưu trữ tại thiết bị',
        paragraphs: [
          'Đề thi và tiến độ có thể được lưu trong localStorage hoặc cơ chế lưu trữ trình duyệt nếu được triển khai. Dữ liệu có thể mất khi xóa dữ liệu website, dùng chế độ riêng tư hoặc đổi thiết bị. Người dùng nên sao lưu nếu có chức năng xuất dữ liệu; không lưu bí mật hoặc dữ liệu nhạy cảm tại localStorage không được bảo vệ.',
        ],
      },
      {
        id: '5.5',
        heading: '5.5. Bên nhận và truyền dữ liệu',
        paragraphs: [
          'Vercel có thể tiếp nhận yêu cầu mạng và nhật ký hạ tầng; Groq có thể tiếp nhận nội dung yêu cầu AI. Phạm vi, vị trí xử lý, thời hạn lưu và nhà thầu phụ phải được xác minh từ cấu hình, hợp đồng và điều khoản dịch vụ. Không tuyên bố dữ liệu luôn ở Việt Nam hoặc không bao giờ được lưu khi chưa xác minh.',
        ],
      },
      {
        id: '5.6',
        heading: '5.6. Chuyển dữ liệu xuyên biên giới',
        paragraphs: [
          'Khi dữ liệu cá nhân được chuyển hoặc xử lý ngoài Việt Nam, chủ thể vận hành phải xác định nghĩa vụ đánh giá tác động, hồ sơ, biện pháp bảo vệ, thông báo và các yêu cầu khác theo luật hiện hành; chỉ chuyển khi đáp ứng điều kiện áp dụng.',
        ],
      },
      {
        id: '5.7',
        heading: '5.7. Thời hạn lưu và xóa',
        paragraphs: [
          'Dữ liệu chỉ được giữ trong thời gian cần thiết cho mục đích đã công bố hoặc nghĩa vụ pháp lý. Thời hạn cụ thể cho tài khoản, nhật ký, yêu cầu AI, bản sao lưu và hỗ trợ phải được xác định trước khi phát hành chính sách. Việc xóa dữ liệu tại trình duyệt không đồng nghĩa xóa bản sao trên máy chủ hoặc bên cung cấp.',
        ],
      },
      {
        id: '5.8',
        heading: '5.8. Quyền của chủ thể dữ liệu',
        paragraphs: [
          'Người dùng được thực hiện các quyền theo luật, bao gồm được biết, đồng ý hoặc rút lại đồng ý, truy cập, chỉnh sửa, yêu cầu xóa, hạn chế hoặc phản đối xử lý, khiếu nại và yêu cầu bồi thường khi có căn cứ. Việc thực hiện có thể chịu các ngoại lệ hợp pháp. Yêu cầu gửi qua email chính thức; xác minh danh tính ở mức cần thiết và phản hồi theo thời hạn pháp luật.',
        ],
      },
      {
        id: '5.9',
        heading: '5.9. Dữ liệu trẻ em',
        paragraphs: [
          'Ưu tiên lợi ích tốt nhất của trẻ. Khi xử lý dựa vào sự đồng ý đối với trẻ từ đủ 7 tuổi, phải bảo đảm sự đồng ý của trẻ và người đại diện theo pháp luật theo quy định áp dụng. Không công khai tên, ảnh, điểm số hoặc thông tin lớp học của trẻ nếu chưa có căn cứ hợp pháp. Người giám hộ có kênh yêu cầu kiểm tra và xóa dữ liệu.',
        ],
      },
      {
        id: '5.10',
        heading: '5.10. Cookie và công nghệ tương tự',
        paragraphs: [
          'Cookie hoặc lưu trữ thiết bị phục vụ chức năng thiết yếu phải được mô tả rõ. Nếu triển khai công cụ phân tích hoặc quảng cáo không thiết yếu, cần thông báo và cung cấp cơ chế lựa chọn phù hợp; không mặc định rằng mọi công nghệ theo dõi đều cần thiết.',
        ],
      },
      {
        id: '5.11',
        heading: '5.11. Bảo mật và sự cố',
        paragraphs: [
          'Áp dụng biện pháp phù hợp với rủi ro như HTTPS, phân quyền, bảo vệ khóa API, giảm thiểu nhật ký và kiểm soát truy cập. Không hệ thống nào tuyệt đối an toàn. Khi phát hiện sự cố, chủ thể vận hành phải khoanh vùng, đánh giá, lưu hồ sơ và thông báo cơ quan có thẩm quyền hoặc người bị ảnh hưởng theo điều kiện, thời hạn pháp luật.',
        ],
      },
      {
        id: '5.12',
        heading: '5.12. Yêu cầu của cơ quan có thẩm quyền',
        paragraphs: [
          'Chỉ cung cấp dữ liệu theo yêu cầu hợp pháp, trong phạm vi cần thiết; lưu hồ sơ xử lý và thông báo người dùng nếu được phép. Không sử dụng điều khoản này làm căn cứ chia sẻ tùy ý.',
        ],
      },
    ],
  },
  {
    id: 'phan-6',
    title: 'Phần 6. Phòng học, chia sẻ và dịch vụ trả phí (nếu triển khai)',
    summary: 'Quy tắc phòng học trực tuyến, bảng xếp hạng, ghi âm/ghi hình và chính sách gói dịch vụ.',
    subsections: [
      {
        id: '6.1',
        heading: '6.1. Phòng học trực tuyến',
        paragraphs: [
          'Chủ phòng có trách nhiệm quản lý quyền tham gia, bảo vệ mã mời và sử dụng dữ liệu người tham gia đúng mục đích. Người tham gia phải tôn trọng nội quy, không quấy rối hoặc chia sẻ nội dung riêng tư. Không mặc định phòng học là riêng tư nếu mã mời có thể bị chuyển tiếp.',
        ],
      },
      {
        id: '6.2',
        heading: '6.2. Kết quả và bảng xếp hạng',
        paragraphs: [
          'Nếu có bảng điểm hoặc xếp hạng, cần thông báo ai có thể xem, dữ liệu nào được hiển thị và cách thay đổi quyền hiển thị. Ưu tiên biệt danh hoặc mã người học thay cho thông tin định danh công khai, đặc biệt với trẻ em.',
        ],
      },
      {
        id: '6.3',
        heading: '6.3. Ghi âm, ghi hình',
        paragraphs: [
          'Nếu phát triển tính năng gọi thoại, video hoặc ghi lại phiên học, cần thông báo riêng về mục đích, người nhận, thời hạn lưu và căn cứ xử lý. Không tự động ghi âm, ghi hình chỉ vì người dùng tham gia phòng.',
        ],
      },
      {
        id: '6.4',
        heading: '6.4. Gói miễn phí và hạn mức',
        paragraphs: [
          'Các tính năng miễn phí có thể có giới hạn kỹ thuật được công bố. Việc thay đổi hạn mức cần minh bạch; không mặc nhiên phát sinh khoản thanh toán hoặc cam kết mua dịch vụ.',
        ],
      },
      {
        id: '6.5',
        heading: '6.5. Thanh toán và gia hạn',
        paragraphs: [
          'Nếu triển khai gói trả phí, trước khi giao dịch phải công bố giá, thuế/phí, thời hạn, quyền lợi, phương thức thanh toán, điều kiện gia hạn và hủy. Không tự động thu phí hoặc gia hạn khi chưa có căn cứ chấp thuận hợp lệ.',
        ],
      },
      {
        id: '6.6',
        heading: '6.6. Hủy và hoàn tiền',
        paragraphs: [
          'Chính sách hoàn tiền cụ thể phải được công bố trước khi bán. Các quyền hủy, hoàn tiền, khiếu nại và bồi thường bắt buộc theo luật được bảo lưu. Không áp dụng điều khoản tuyệt đối không hoàn tiền trong mọi trường hợp.',
        ],
      },
    ],
  },
  {
    id: 'phan-7',
    title: 'Phần 7. Trách nhiệm pháp lý, khiếu nại và hiệu lực',
    summary: 'Trách nhiệm chủ thể vận hành, giới hạn dịch vụ, khiếu nại, luật áp dụng và hiệu lực.',
    subsections: [
      {
        id: '7.1',
        heading: '7.1. Trách nhiệm của chủ thể vận hành',
        paragraphs: [
          'Cung cấp thông tin trung thực, thực hiện nghĩa vụ bảo vệ dữ liệu và quyền lợi người dùng, xử lý lỗi và khiếu nại phù hợp. Không dùng nội dung miễn trừ để loại bỏ trách nhiệm bắt buộc, trách nhiệm do hành vi vi phạm pháp luật hoặc quyền yêu cầu bồi thường hợp pháp.',
        ],
      },
      {
        id: '7.2',
        heading: '7.2. Giới hạn dịch vụ',
        paragraphs: [
          'Dịch vụ phụ thuộc thiết bị, trình duyệt, hạ tầng mạng và bên cung cấp. Không cam kết vận hành liên tục hoặc đầu ra AI luôn chính xác. Nếu gián đoạn, chủ thể vận hành cần thông báo khi khả thi, giảm thiểu ảnh hưởng và thực hiện nghĩa vụ đã cam kết.',
        ],
      },
      {
        id: '7.3',
        heading: '7.3. Trách nhiệm người dùng',
        paragraphs: [
          'Người dùng chịu trách nhiệm đối với hành vi vi phạm do mình thực hiện và nội dung mình cung cấp trong phạm vi pháp luật quy định. Trách nhiệm bồi thường phải dựa trên căn cứ pháp lý, thiệt hại và mối quan hệ nhân quả; không mặc nhiên chuyển mọi rủi ro sang người dùng.',
        ],
      },
      {
        id: '7.4',
        heading: '7.4. Bất khả kháng',
        paragraphs: [
          'Trường hợp sự kiện đáp ứng điều kiện bất khả kháng theo luật, bên bị ảnh hưởng thông báo và thực hiện biện pháp giảm thiểu hợp lý. Sự cố kỹ thuật thông thường không đương nhiên là bất khả kháng.',
        ],
      },
      {
        id: '7.5',
        heading: '7.5. Chấm dứt sử dụng',
        paragraphs: [
          'Người dùng có thể ngừng sử dụng, yêu cầu đóng tài khoản nếu có và thực hiện quyền dữ liệu. Khi dịch vụ ngừng hoạt động, chủ thể vận hành nên thông báo trước trong khả năng, tạo cơ hội xuất dữ liệu nếu hỗ trợ và xử lý nghĩa vụ còn tồn tại.',
        ],
      },
      {
        id: '7.6',
        heading: '7.6. Khiếu nại và tranh chấp',
        paragraphs: [
          'Gửi phản ánh qua email công bố, kèm mô tả vấn đề và thông tin cần thiết. Các bên ưu tiên thương lượng thiện chí; nếu không giải quyết được, người dùng có quyền tiếp cận cơ quan bảo vệ người tiêu dùng, cơ quan có thẩm quyền hoặc tòa án theo pháp luật. Không bắt buộc từ bỏ quyền khởi kiện.',
        ],
      },
      {
        id: '7.7',
        heading: '7.7. Luật áp dụng và thay đổi',
        paragraphs: [
          'Áp dụng pháp luật Việt Nam, không loại trừ quyền bắt buộc khác nếu có. Thay đổi trọng yếu phải được thông báo trước khi có hiệu lực; khi cần sự đồng ý mới phải thu thập lại. Không hồi tố để làm mất quyền đã phát sinh.',
        ],
      },
      {
        id: '7.8',
        heading: '7.8. Hiệu lực và liên hệ',
        paragraphs: [
          'Nếu một điều khoản không có hiệu lực, phần còn lại tiếp tục áp dụng trong phạm vi hợp pháp. Bản tiếng Việt là bản chính dự kiến. Mọi thông tin liên hệ, ngày hiệu lực và phiên bản phải được hoàn thiện trước khi công bố.',
        ],
      },
    ],
  },
  {
    id: 'phu-luc-a',
    title: 'Phụ lục A. Căn cứ pháp lý và nguồn tham khảo',
    summary: 'Các luật Việt Nam liên quan (91/2025/QH15, 134/2025/QH15, SHTT) và tài liệu nhà cung cấp.',
    bullets: [
      {
        text: 'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, hiệu lực 01/01/2026.',
        url: 'https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160&typegroup=',
      },
      {
        text: 'Nghị định 356/2025/NĐ-CP, hiệu lực 01/01/2026.',
        url: 'https://chinhphu.vn/?classid=0&docid=216387&pageid=27160',
      },
      {
        text: 'Luật Trí tuệ nhân tạo số 134/2025/QH15, hiệu lực 01/03/2026.',
        url: 'https://xaydungchinhsach.chinhphu.vn/nhung-noi-dung-dang-chu-y-cua-luat-tri-tue-nhan-tao-119260212091614393.htm',
      },
      {
        text: 'Luật Sở hữu trí tuệ và các luật sửa đổi, bao gồm Luật 131/2025/QH15.',
        url: 'https://vbpl.moj.gov.vn/TW/Pages/vbpq-toanvan.aspx?ItemID=187492',
      },
      {
        text: 'Các văn bản cần rà soát bổ sung theo mô hình vận hành: Bộ luật Dân sự 91/2015/QH13; Luật Trẻ em 102/2016/QH13; Luật Bảo vệ quyền lợi người tiêu dùng 19/2023/QH15; Luật Giao dịch điện tử 20/2023/QH15; pháp luật an ninh mạng, thương mại điện tử và văn bản hướng dẫn hiện hành.',
        url: 'https://vbpl.vn/',
      },
      {
        text: 'Tài liệu nhà cung cấp: Groq Legal (console.groq.com/docs/legal), Groq Privacy Policy (groq.com/privacy-policy), Vercel Privacy Policy (vercel.com/legal/privacy-policy). Chính sách website của nhà cung cấp không thay thế điều khoản xử lý dữ liệu khách hàng API.',
      },
    ],
  },
  {
    id: 'phu-luc-b',
    title: 'Phụ lục B. Danh mục kiểm tra trước khi công bố',
    summary: 'Checklist nội bộ cần hoàn tất trước khi phát hành chính thức.',
    checklist: [
      'Xác định chủ thể vận hành, địa chỉ, email hỗ trợ và đầu mối bảo vệ dữ liệu.',
      'Kiểm kê luồng dữ liệu thực tế: trình duyệt, Vercel, Groq, cơ sở dữ liệu, analytics, log và sao lưu. Xác minh vùng lưu trữ, hợp đồng xử lý và thời hạn lưu từng loại.',
      'Thiết kế thông báo trước khi gửi AI; ghi nhận phiên bản chấp thuận và lựa chọn riêng cho các mục đích tùy chọn.',
      'Thiết lập cơ chế quyền dữ liệu, xác minh người giám hộ, xóa dữ liệu và phản hồi khiếu nại.',
      'Đánh giá tác động xử lý và chuyển dữ liệu xuyên biên giới, nghĩa vụ phân loại rủi ro AI và hồ sơ theo quy định nếu áp dụng.',
      'Kiểm tra quyền tài liệu, giấy phép mã nguồn mở, quy trình gỡ nội dung và báo cáo sai sót AI.',
      'Kiểm thử khóa API phía máy chủ, phân quyền phòng học, giới hạn yêu cầu, nhật ký tối thiểu và quy trình sự cố.',
      'Nếu thu phí: rà soát nghĩa vụ đăng ký/thông báo, thuế, thanh toán, giao dịch từ xa, hoàn tiền và bảo vệ người tiêu dùng.',
      'Rà soát luật sư; loại bỏ mục nội bộ này khỏi bản công bố, điền thông tin còn thiếu và chỉ công bố mô tả đúng tính năng thực tế.',
    ],
  },
];
