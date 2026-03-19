import { useNavigate } from "react-router-dom";
import "./UserAgreement.scss";

function UserAgreement() {
  const navigate = useNavigate();

  return (
    <div className="user-agreement-container">
      <div className="agreement-content">
        <button className="back-button" onClick={() => navigate(-1)}>
          ← 返回
        </button>

        <h1 className="agreement-title">用户协议</h1>

        <div className="agreement-body">
          <section className="agreement-section">
            <h2>1. 协议的接受</h2>
            <p>
              欢迎使用琥珀AI数字人平台！当您注册、登录或使用本平台服务时，即表示您已阅读、理解并同意接受本用户协议的全部内容。
              本协议是您与琥珀AI数字人平台运营方之间就使用本平台服务所订立的协议。
            </p>
          </section>

          <section className="agreement-section">
            <h2>2. 服务内容</h2>
            <p>
              2.1 本平台向用户提供AI数字人相关服务，包括但不限于数字人形象创建、语音合成、知识库管理、内容管理等功能。
            </p>
            <p>
              2.2 我们保留随时修改或中断服务而不需通知用户的权利。我们行使修改或中断服务的权利，不需对用户或第三方负责。
            </p>
          </section>

          <section className="agreement-section">
            <h2>3. 用户账户</h2>
            <p>
              3.1 用户在注册时需要提供真实、准确、完整的个人资料，并及时更新个人资料。
            </p>
            <p>
              3.2 用户对以其账户进行的所有活动和事件负全部责任。
            </p>
            <p>
              3.3 用户不得将账户转让或授权给他人使用，否则由此产生的一切责任由用户自行承担。
            </p>
          </section>

          <section className="agreement-section">
            <h2>4. 用户行为规范</h2>
            <p>
              4.1 用户在使用本平台服务时，必须遵守相关法律法规，不得利用本平台从事违法违规活动。
            </p>
            <p>
              4.2 禁止用户发布以下内容：
            </p>
            <ul>
              <li>反对宪法所确定的基本原则的</li>
              <li>危害国家安全，泄露国家秘密，颠覆国家政权，破坏国家统一的</li>
              <li>损害国家荣誉和利益的</li>
              <li>煽动民族仇恨、民族歧视，破坏民族团结的</li>
              <li>破坏国家宗教政策，宣扬邪教和封建迷信的</li>
              <li>散布谣言，扰乱社会秩序，破坏社会稳定的</li>
              <li>散布淫秽、色情、赌博、暴力、凶杀、恐怖或者教唆犯罪的</li>
              <li>侮辱或者诽谤他人，侵害他人合法权益的</li>
              <li>含有法律、行政法规禁止的其他内容的</li>
            </ul>
          </section>

          <section className="agreement-section">
            <h2>5. 知识产权</h2>
            <p>
              5.1 本平台的所有内容，包括但不限于文字、图片、音频、视频、软件、程序、版面设计等均由本平台或相关权利人依法享有知识产权。
            </p>
            <p>
              5.2 用户在使用本平台服务过程中产生的内容，其知识产权归用户所有，但用户授予本平台在全球范围内免费、非独家、可转授权的使用权利。
            </p>
          </section>

          <section className="agreement-section">
            <h2>6. 免责声明</h2>
            <p>
              6.1 本平台不对用户发布的内容的准确性、完整性、真实性进行保证。
            </p>
            <p>
              6.2 因不可抗力、网络故障、系统维护等原因导致服务中断或终止的，本平台不承担任何责任。
            </p>
            <p>
              6.3 用户因使用本平台服务而遭受的任何损失，本平台仅在法律允许的范围内承担责任。
            </p>
          </section>

          <section className="agreement-section">
            <h2>7. 协议的修改</h2>
            <p>
              本平台有权根据需要修改本协议条款。修改后的协议一经公布即生效，并代替原来的协议。
              用户可随时查阅最新协议条款。如用户不同意修改后的协议，可以停止使用本平台服务。
              继续使用本平台服务则视为用户接受修改后的协议。
            </p>
          </section>

          <section className="agreement-section">
            <h2>8. 法律适用与争议解决</h2>
            <p>
              8.1 本协议的订立、执行和解释及争议的解决均应适用中华人民共和国法律。
            </p>
            <p>
              8.2 如就本协议内容或其执行发生争议，双方应尽力友好协商解决；
              协商不成时，任何一方均可向本平台所在地有管辖权的人民法院提起诉讼。
            </p>
          </section>

          <section className="agreement-section">
            <h2>9. 联系我们</h2>
            <p>
              如您对本协议有任何疑问或建议，请通过以下方式联系我们：
            </p>
            <p>邮箱：support@hupoai.com</p>
            <p>电话：400-xxx-xxxx</p>
          </section>

          <section className="agreement-section">
            <h2>10. 协议生效</h2>
            <p>
              本协议自用户同意并注册成为本平台用户之日起生效。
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

export default UserAgreement;
