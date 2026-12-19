# API reference

| Method       | Endpoint           | Purpose                         | Access    |
| ------------ | ------------------ | ------------------------------- | --------- |
| POST         | /api/auth/{action} | register or login               | Public    |
| GET          | /api/me            | Workspace state by role         | Signed in |
| DELETE       | /api/me            | Remove student account          | Student   |
| POST         | /api/logout        | Invalidate sessions             | Signed in |
| POST         | /api/profile       | Save academic and career inputs | Student   |
| GET, POST    | /api/quiz          | Draw or grade questions         | Student   |
| POST         | /api/interview     | Check STAR structure            | Student   |
| POST         | /api/predict       | Save placement estimate         | Student   |
| POST         | /api/simulate      | Evaluate hypothetical marks     | Student   |
| POST, DELETE | /api/resume        | Analyze or erase results        | Student   |
| POST         | /api/task/{day}    | Record practice                 | Student   |
| POST, DELETE | /api/chat          | Ask or clear history            | Student   |
| GET          | /api/report/{fmt}  | Export pdf, xlsx or csv         | Signed in |

Send the returned token as Authorization Bearer credentials. Upload file and optional jd as multipart fields. Quiz draws replace the previous token. Only the latest draw can be graded once. See [Swagger](http://127.0.0.1:8001/docs).
