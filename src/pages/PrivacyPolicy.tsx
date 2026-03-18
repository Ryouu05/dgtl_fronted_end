import { useNavigate } from "react-router-dom";
import "./PrivacyPolicy.scss";

function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <div className="policy-container">
      <div className="policy-content">
        <button className="back-button" onClick={() => navigate(-1)}>
          ← 返回
        </button>

        <h1 className="policy-title">隐私政策</h1>

        <div className="policy-intro">
          <p>
            琥珀AI数字人平台（以下简称"我们"）非常重视用户的隐私保护和个人信息安全。
            本隐私政策将帮助您了解我们收集、使用、存储和保护您的个人信息的方式。
            请您在使用我们的服务前，仔细阅读并充分理解本政策。
          </p>
        </div>

        <div className="policy-body">
          <section className="policy-section">
            <h2>1. 信息收集</h2>
            <p>
              1.1 <strong>账户信息：</strong>当您注册账户时，我们会收集您的用户名、邮箱、手机号、密码等信息。
            </p>
            <p>
              1.2 <strong>内容信息：</strong>您在使用本平台过程中创建的数字人形象、语音、知识库等内容信息。
            </p>
            <p>
              1.3 <strong>日志信息：</strong>当您访问或使用我们的服务时，我们会自动收集您的IP地址、浏览器类型、访问时间、操作记录等信息。
            </p>
            <p>
              1.4 <strong>设备信息：</strong>您的设备型号、操作系统、唯一设备标识符等信息。
            </p>
          </section>

          <section className="policy-section">
            <h2>2. 信息使用</h2>
            <p>
              我们收集和使用您的个人信息，旨在向您提供更优质的服务体验。具体用途包括：
            </p>
            <ul>
              <li>创建和管理您的账户</li>
              <li>提供您请求的服务和功能</li>
              <li>验证您的身份并保障账户安全</li>
              <li>发送服务通知和重要提醒</li>
              <li>改进和优化我们的产品和服务</li>
              <li>防范欺诈和滥用行为</li>
              <li>遵守法律法规要求</li>
            </ul>
          </section>

          <section className="policy-section">
            <h2>3. 信息共享</h2>
            <p>
              3.1 <strong>不会出售：</strong>我们不会向任何第三方出售您的个人信息。
            </p>
            <p>
              3.2 <strong>共享范围：</strong>除以下情况外，我们不会与任何第三方共享您的个人信息：
            </p>
            <ul>
              <li>获得您的明确同意</li>
              <li>根据法律法规或政府主管部门要求</li>
              <li>为维护我们的合法权益</li>
              <li>与我们的关联公司或合作伙伴共享（仅限于提供服务所必需的范围）</li>
            </ul>
            <p>
              3.3 <strong>公开披露：</strong>我们仅在法律法规要求、诉讼或政府主管部门强制要求的情况下，才会公开披露您的个人信息。
            </p>
          </section>

          <section className="policy-section">
            <h2>4. 信息存储</h2>
            <p>
              4.1 <strong>存储地点：</strong>您的个人信息将存储在中华人民共和国境内的服务器上。
            </p>
            <p>
              4.2 <strong>存储期限：</strong>我们仅在实现本政策所述目的所需的期间内保留您的个人信息。
              账户注销后，我们将在法律允许的范围内尽快删除或匿名化处理您的个人信息。
            </p>
            <p>
              4.3 <strong>安全措施：</strong>我们采用业界先进的安全技术和措施保护您的个人信息，
              包括但不限于数据加密、访问控制、安全审计等。
            </p>
          </section>

          <section className="policy-section">
            <h2>5. Cookie的使用</h2>
            <p>
              5.1 为确保网站正常运转，我们会在您的计算机或移动设备上存储名为Cookie的小数据文件。
            </p>
            <p>
              5.2 我们使用Cookie用于记住您的身份、保存您的偏好设置、分析网站使用情况等。
            </p>
            <p>
              5.3 您可以通过浏览器设置拒绝或删除Cookie，但这可能影响您使用我们服务的功能。
            </p>
          </section>

          <section className="policy-section">
            <h2>6. 您的权利</h2>
            <p>
              在使用我们的服务期间，您享有以下权利：
            </p>
            <ul>
              <li><strong>访问权：</strong>您可以随时查看和访问我们收集的关于您的个人信息</li>
              <li><strong>更正权：</strong>您可以要求我们更正不准确的个人信息</li>
              <li><strong>删除权：</strong>在特定条件下，您可以要求我们删除您的个人信息</li>
              <li><strong>限制处理权：</strong>您可以要求我们限制对您的个人信息的处理</li>
              <li><strong>数据可携权：</strong>您可以要求我们将您的个人信息转移给您指定的第三方</li>
              <li><strong>反对权：</strong>您可以反对我们处理您的个人信息</li>
              <li><strong>注销权：</strong>您可以随时注销账户</li>
            </ul>
            <p>
              如需行使上述权利，请通过本政策第9节提供的方式联系我们。
            </p>
          </section>

          <section className="policy-section">
            <h2>7. 未成年人保护</h2>
            <p>
              7.1 我们的服务面向成年人。如果您是未满18周岁的未成年人，请在监护人的陪同下阅读并理解本政策。
            </p>
            <p>
              7.2 我们不会故意收集未成年人的个人信息。如果我们发现收集了未成年人的个人信息，
              将采取措施尽快删除相关信息。
            </p>
          </section>

          <section className="policy-section">
            <h2>8. 政策更新</h2>
            <p>
              我们可能会不时更新本隐私政策。更新后的政策一旦发布即代替原政策。
              我们会在本页面上发布对本政策所做的任何变更。
              建议您定期查看本政策以了解我们如何保护您的信息。
            </p>
          </section>

          <section className="policy-section">
            <h2>9. 联系我们</h2>
            <p>
              如果您对本隐私政策有任何疑问、意见或建议，或需要行使您的权利，
              请通过以下方式联系我们：
            </p>
            <p><strong>邮箱：</strong>privacy@hupoai.com</p>
            <p><strong>电话：</strong>400-xxx-xxxx</p>
            <p><strong>地址：</strong>中国 xxx省 xxx市 xxx区 xxx街道 xxx号</p>
            <p>
              我们将在15个工作日内回复您的请求。
            </p>
          </section>

          <section className="policy-section">
            <h2>10. 生效日期</h2>
            <p>
              本隐私政策自2026年3月18日起生效。
            </p>
            <p className="update-time">
              最后更新时间：2026年3月18日
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export default PrivacyPolicy;
