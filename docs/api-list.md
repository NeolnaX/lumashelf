# LumaShelf 核心 API 接口列表

| 功能 | URL Path | 方法 | 请求示例 | 成功响应示例 |
| --- | --- | --- | --- | --- |
| 用户注册 | `/api/auth/register` | POST | `{"username":"admin","password":"123456"}` | `{"token":"...","user":{"id":1,"username":"admin","role":"admin"}}` |
| 用户登录 | `/api/auth/login` | POST | `{"username":"admin","password":"123456"}` | `{"token":"...","user":{"id":1,"username":"admin","role":"admin"}}` |
| 获取当前用户 | `/api/auth/me` | GET | Header: `Authorization: Bearer token` | `{"user":{"id":1,"username":"admin","role":"admin"}}` |
| 收藏列表 | `/api/items?type=图书&status=已完成` | GET | Header: `Authorization: Bearer token` | `{"items":[{"id":1,"title":"Vue3项目实践","type":"图书","status":"已完成"}]}` |
| 新增收藏 | `/api/items` | POST | `{"title":"Vue3项目实践","type":"课程","status":"进行中","rating":4,"note":"学习记录"}` | `{"item":{"id":1,"title":"Vue3项目实践"}}` |
| 收藏详情 | `/api/items/:id` | GET | Header: `Authorization: Bearer token` | `{"item":{"id":1,"title":"Vue3项目实践"}}` |
| 修改收藏 | `/api/items/:id` | PUT | `{"title":"Vue3项目实践","type":"课程","status":"已完成","rating":5,"note":"已学完"}` | `{"item":{"id":1,"status":"已完成"}}` |
| 删除收藏 | `/api/items/:id` | DELETE | Header: `Authorization: Bearer token` | `{"ok":true}` |
| 管理员用户列表 | `/api/admin/users` | GET | 管理员 Token | `{"users":[{"id":1,"username":"admin","role":"admin"}]}` |
| 管理员收藏列表 | `/api/admin/items` | GET | 管理员 Token | `{"items":[{"id":1,"username":"admin","title":"Vue3项目实践"}]}` |

说明：系统首个注册用户自动成为管理员，后续注册用户默认为普通用户。
