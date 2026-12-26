# 音乐条目数据格式说明

一个**项目**指自成一体的音乐作品合集，可能是单曲，可能是单曲不同版本的集合，也可能是多首单曲组成的专辑/EP。

项目中每一个最小组成成分的音乐作品称为**条目**。

每一个项目对应于本文件夹下的一个YAML文件，以结构化数据定义其元信息。

**资源**指一份用户可下载的文件，对应 `https://static.robomico.cn/` 上的一个托管文件URL，同时附有一份与之关联的协议。

- `name`: 项目名称。
  - `en`: 名称的英文译名。
  - `zh-CN`: 名称的中文译名。
- `type`: 项目类型。可能是：`single` 单曲，`album` 专辑。
- `background`: 图片URL，用于项目页面的横幅背景图，和作品目录中的块背景。未指定时默认为`/assets/img/banner-bg-default.png`。
- `release_date`: 发布日期，格式为 `2026-01-01`。
- `links`: 该项目关联的外部链接，表示为一系列键值对。允许的键包括`ncm`、`bandcamp`、`bilibili`、`youtube`。
- `entries`: 该项目的条目列表，可能为空（例如只有一个版本的单曲）。键为条目的内部ID，值是一个符合以下格式的对象：
  - `name`: 条目名称，含 `en` 与 `zh-CN` 项表示多语言译名。
  - `release_date`: 条目的发布日期，可选。
  - `links`: 该条目关联的外部链接，格式同前。
  - `resources`: 该条目的资源列表。键为资源的内部ID，值是一个符合以下格式的对象：
    - `license`: 该资源适用的协议。允许的值有：`cc-by-4.0`、`arr`（All Rights Reserved）、`bootleg`（未授权改编）。
    - `filename`: 该资源的文件名。最终得到的下载链接为 `https://static.robomico.cn/music/<项目ID>/<filename>?download`，其中 `?download` 用于触发静态资源主机返回附件下载响应头。
- `resources`: 该项目的资源列表，格式同前。

项目页面的正文保存在 `music-projects/<语言>/<项目ID>.md` 中（语言目录为 `en`、`zh-CN`），文件使用 `music-project` 布局，正文支持 Markdown；页面中的结构化内容由该布局根据本文件夹的 YAML 元信息自动渲染。

注意：以上出现的 `https://static.robomico.cn/` 链接仅为方便表述所用，实际实现应使用[static-link](/_includes/static-link.html)函数获取基础URL，并在下载链接末尾附加 `?download` 查询参数。
